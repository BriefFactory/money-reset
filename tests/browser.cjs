const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const output=process.env.REVIEW_OUTPUT || path.join(root,'browser-results');
const base='https://money-reset.test';
const deadline=setTimeout(()=>{console.error('Browser check deadline');process.exit(1);},45000);

(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch({args:['--disable-gpu','--in-process-gpu','--renderer-process-limit=1']});
  const checks=[];
  try {
    const context=await browser.newContext({viewport:{width:390,height:844}});
    let external=0;
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==base){external++;return route.abort();}
      const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
      if(!file.startsWith(root+path.sep))return route.abort();
      return route.fulfill({path:file});
    });
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    for(const width of [390,768,1440]) {
      await page.setViewportSize({width,height:900});
      await page.goto(base+'/');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.locator('#clearDebts').click();
      assert.match(await page.locator('#debtResults').textContent(),/Enter at least one debt/);
      await page.locator('#debts input[data-f="balance"]').fill('1000');
      await page.locator('#debts input[data-f="min"]').fill('-50');
      assert.match(await page.locator('#warn0').textContent(),/zero or more/);
      assert.ok(!/month null|NaN/.test(await page.locator('#debtResults').textContent()));
      await page.locator('#resetDebts').click();
      assert.match(await page.locator('#debtResults').textContent(),/40/);
      await page.locator('#tab-debt').focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#tab-pay').getAttribute('aria-selected'),'true');
      await page.locator('#amount').fill('0');
      assert.match(await page.locator('#payResults').textContent(),/Enter your take-home/);
      await page.locator('#resetBills').click();
      assert.match(await page.locator('#payResults').textContent(),/26/);
      await page.screenshot({path:path.join(output,'paycheck-'+width+'.png'),fullPage:false});
      checks.push({width,overflow:false,emptyDebt:true,invalidTerms:true,keyboardTabs:true,emptyPay:true,reset:true});
    }
    assert.equal(external,0);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
  fs.writeFileSync(path.join(output,'browser.json'),JSON.stringify(checks,null,2));
  clearTimeout(deadline);
  console.log('PASS: three responsive sizes, calculator empty/error/reset states, keyboard tabs, zero external requests');
})().catch(error=>{clearTimeout(deadline);console.error(error);process.exitCode=1;});
