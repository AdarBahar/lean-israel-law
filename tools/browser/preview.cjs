const {chromium}=require("playwright-core"), path=require("node:path"), fs=require("node:fs"), assert=require("node:assert/strict");
const out=process.env.PENSION_PREVIEWS;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try {
 for (const lang of ["he","en"]) {
 const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1360,height:960}});
 const root="http://preview.test/lean-israel-law/";
 await page.route("**/*",r=>{
  const url=r.request().url();
  if(url.startsWith("https://api.github.com/repos/matanpaul/lean-israel-law/pulls?"))return r.continue();
  if(!url.startsWith(root))return r.abort();
  return r.fulfill({path:path.join(__dirname,"../../docs",new URL(url).pathname.slice(new URL(root).pathname.length))});
 });
 await page.goto(root+"index.html");
 if(lang==="en")await page.click("#lang");
 await page.evaluate(()=>document.fonts.ready);
 if(!await page.locator('#community li').count()){
   await page.locator('#community li').first().waitFor({timeout:5500}).catch(()=>{});
 }
 if(!await page.locator('#community li').count()){
  console.log("Using confirmed merge snapshot");
  await page.route("https://api.github.com/**",r=>r.fulfill({headers:{"access-control-allow-origin":"*"},json:[{"user":{"login":"michi-tz","type":"User"},"merged_at":"2026-12-13T21:07:07Z","base":{"ref":"main"},"number":14,"labels":[]},{"user":{"login":"nmkleiner","type":"User"},"merged_at":"2026-12-13T21:06:33Z","base":{"ref":"main"},"number":15,"labels":[]},{"user":{"login":"michi-tz","type":"User"},"merged_at":"2026-12-13T21:06:04Z","base":{"ref":"main"},"number":12,"labels":[]},{"user":{"login":"heelago","type":"User"},"merged_at":"2026-12-12T22:38:04Z","base":{"ref":"main"},"number":1,"labels":[]}]}));
  await page.reload();
 }
 await page.waitForSelector("#community li");
 console.log(await page.innerText("#community"));
 for(const [width,name] of [[1360,"desktop"],[390,"mobile"]]){
  await page.setViewportSize({width,height:900});
  await page.evaluate(()=>document.fonts.ready);
  const base=out+"/"+lang+"-"+name;
  await page.screenshot({path:base+"-full.png",fullPage:true});
  const clip=await page.evaluate(()=>{
    const start=document.querySelector("#contribute").getBoundingClientRect().top+scrollY-24;
    const end=document.querySelector("#community").getBoundingClientRect().bottom+scrollY+24;
    return {x:0,y:Math.floor(start),width:innerWidth,height:Math.ceil(end-start)};
  });
  await page.screenshot({path:base+".png",clip,fullPage:true});
  await page.locator('#community').screenshot({path:base+"-panel.png"});
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
 }
 await page.close();
 }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})