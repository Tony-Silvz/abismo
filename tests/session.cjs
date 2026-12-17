'use strict';

const {existsSync,readFileSync}=require('node:fs');
const {createServer}=require('node:http');
const {homedir}=require('node:os');
const path=require('node:path');
const {once}=require('node:events');

async function withBrowser(origin,run){
  const helper=path.join(homedir(),'.agents/skills/playwright-local-headed/scripts/session.cjs');
  if(existsSync(helper)){
    const {openLocalSession}=require(helper);
    const session=await openLocalSession({origin,headed:false,channel:'chrome'});
    try{return await run(session.page,origin)}
    finally{await session.close()}
  }

  const {chromium}=require('playwright');
  const browser=await chromium.launch({headless:true,channel:'chrome',chromiumSandbox:true});
  try{
    const context=await browser.newContext({serviceWorkers:'block'});
    try{
      await context.route('**/*',route=>
        new URL(route.request().url()).origin===origin?route.continue():route.abort());
      await context.routeWebSocket('**/*',socket=>socket.close());
      return await run(await context.newPage(),origin);
    }finally{await context.close()}
  }finally{await browser.close()}
}

async function withGamePage(run){
  const html=readFileSync(path.join(__dirname,'..','Abismo.html'));
  const server=createServer((req,res)=>{
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(html);
  });
  server.listen(0,'127.0.0.1');
  try{
    await once(server,'listening');
    return await withBrowser('http://127.0.0.1:'+server.address().port,run);
  }finally{server.close()}
}

module.exports={withGamePage};
