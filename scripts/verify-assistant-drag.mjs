import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('..', import.meta.url));
const { chromium } = createRequire(new URL('../frontend/package.json', import.meta.url))('playwright');
const probe = createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
const server=spawn('pnpm',['--dir','frontend','exec','vite','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:root,detached:true,stdio:'ignore'});
const output=`${root}/frontend/test-results/assistant-drag`;await mkdir(output,{recursive:true});
let browser,page;const checks=[],errors=[];
const check=name=>{checks.push(name);console.log(`PASS ${name}`);};
try{
 for(let n=0;n<120;n++){if(server.exitCode!==null)throw Error('Vite stopped');try{if((await fetch(`http://127.0.0.1:${port}`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000},hasTouch:true,reducedMotion:'reduce'});
 await context.addInitScript(()=>localStorage.setItem('opendata-token','mock-assistant-verification'));
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const launcher=page.locator('.assistant-launcher'),panel=page.locator('.assistant-panel');
 const box=async()=>launcher.boundingBox();
 const placement=async()=>launcher.evaluate(el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}));
 const closed=async()=>assert.equal(await panel.count(),0);
 const drag=async(x,y)=>{const b=await box();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(x,y,{steps:12});await page.mouse.up();};
 const fits=async locator=>{let b;for(let n=0;n<30;n++){b=await locator.boundingBox();const v=page.viewportSize();if(b && b.x>=0 && b.y>=0 && b.x+b.width<=v.width+1 && b.y+b.height<=v.height+1)return;await page.waitForTimeout(50);}assert.fail(JSON.stringify(b));};
 await page.goto(`http://127.0.0.1:${port}/tasks`);await launcher.waitFor();
 await drag(180,180);await closed();const saved=await page.evaluate(()=>localStorage.getItem('opendata-assistant-position-v1'));assert.ok(saved);check('mouse drag moves launcher without opening');
 const placed=await placement();await page.reload();await launcher.waitFor();assert.ok(Math.abs((await placement()).x-placed.x)<1);check('refresh restores placement');
 await page.goto(`http://127.0.0.1:${port}/vehicles`);await launcher.waitFor();assert.ok(Math.abs((await placement()).x-placed.x)<1);check('route navigation preserves placement');
 await page.waitForTimeout(400);await launcher.click();await panel.waitFor();await fits(panel);await drag(1350,800);await fits(panel);assert.equal(await panel.count(),1);check('click opens and open panel follows drag');
 await page.keyboard.press('Escape');await closed();await drag(-100,-100);await fits(launcher);await drag(1700,1200);await fits(launcher);check('all drag bounds stay in viewport');
 await launcher.focus();const before=await box();await page.keyboard.press('ArrowLeft');assert.ok((await box()).x<before.x);await page.keyboard.press('Home');assert.equal(await page.evaluate(()=>localStorage.getItem('opendata-assistant-position-v1')),null);check('keyboard move and reset');
 await drag(1000,700);await page.setViewportSize({width:375,height:740});await fits(launcher);await page.waitForTimeout(400);await launcher.click();await panel.waitFor();await fits(panel);await page.screenshot({path:`${output}/mobile-light.png`});await page.keyboard.press('Escape');
 await page.evaluate(()=>{localStorage.setItem('app-locale','en-US');localStorage.setItem('app-theme','dark');});await page.reload();await launcher.waitFor();
 const cdp=await context.newCDPSession(page);const b=await box();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+28,y:b.y+28}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:90,y:120}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await closed();await fits(launcher);assert.ok((await box()).y<150);check('touch drag avoids opening and page scroll');
 await page.waitForTimeout(400);await launcher.click();await panel.waitFor();await fits(panel);await page.screenshot({path:`${output}/mobile-dark-en.png`});await page.keyboard.press('Escape');
 await page.evaluate(()=>localStorage.setItem('opendata-assistant-position-v1','{"x":"invalid","y":null}'));await page.reload();await launcher.waitFor();await fits(launcher);check('narrow viewports, themes, locales and invalid stored data');
 assert.deepEqual(errors,[]);check('no browser runtime errors');
 await writeFile(`${output}/report.json`,JSON.stringify({passed:true,checks,errors},null,2));
}catch(error){await page?.screenshot({path:`${output}/failure.png`});await writeFile(`${output}/report.json`,JSON.stringify({passed:false,checks,errors,error:String(error.stack)},null,2));throw error;}
finally{await browser?.close();try{process.kill(-server.pid,'SIGTERM');}catch(e){if(e.code!=='ESRCH')throw e;}}
