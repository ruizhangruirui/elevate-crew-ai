import asyncio,json,re
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright,expect
OUT=Path(__file__).parent
expect.set_options(timeout=15000)
role=dict(id='fixture-role',direction_id='fixture-direction',title='Senior AI Research Scientist',description='Develop reliable AI research systems.',level_min=5,level_max=7,target_count=1,criticality='critical',sort_order=0,archived=False,domains=[],knowledge=[],leadership=[],experience=[],skills=[dict(skill='Machine learning',level='Expert',priority='High')],kpa=None,recommended_action=[],recruiting_archived=True,job_family='AI Research',seniority='Senior',department='AI Research Lab',location='Zurich',position_type='Individual Contributor',position_status='Active',position_criticality='High',talent_scarcity='High',replacement_difficulty='High',time_to_competence='12 months',succession_required=True,expected_outcomes_6m=['Deliver a validated research prototype.'],expected_outcomes_12m=['Publish reproducible research results.'],assessment_dimensions=['Research quality'])
tables={'orgs':[dict(id='fixture-org',name='Fixture Lab')],'directions':[dict(id='fixture-direction',org_id='fixture-org',title='AI Research',description='',sort_order=0,archived=False)],'roles':[role]}
def decode(n):
 if n['t']==10: return dict(zip(n['p']['k'],map(decode,n['p']['v'])))
 if n['t']==9: return list(map(decode,n['a']))
 if n['t']==2: return {0:None,1:None,2:True,3:False}.get(n.get('s'))
 return n.get('s')
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  for width,height,filled in [(1280,1800,True),(855,756,True),(588,756,True),(390,844,False)]:
   holders=[dict(id='holder',org_id='fixture-org',name='Position Holder',role_id=role['id'] if filled else None,status='onboard',archived=False,level=6,assessed_skills=[],tags=[]),dict(id='other',org_id='fixture-org',name='Other Person',role_id='other-role',status='onboard',archived=False,level=6,assessed_skills=[],tags=[])]
   tables['people']=holders
   tables['person_role_fit']=[dict(person_id='other',role_id=role['id'],fit_score=99,summary='Other person historical assessment.',strengths=[],gaps=[],recommendation='Historical only.')]
   state={'fail_reads':False}
   requests=[];errors=[]
   context=await browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce');page=await context.new_page()
   page.on('pageerror',lambda e:errors.append(str(e)))
   async def mock(route):
    req=route.request
    if req.method=='GET' and urlparse(req.url).path.endswith('05d540c91ea9147d57c434f81d698c2e3ff5d23ba136ebab060a4513339a2b8c'):result=dict(id='fixture-owner',email='fixture@example.invalid',name='Fixture Owner',role='owner',scope_node_ids=[],status='active',must_change_password=False)
    elif req.method=='GET':result=[]
    else:
     spec=decode(json.loads(req.post_data)['t'])['data']
     if 'table' not in spec:
      requests.append(spec)
      result=[dict(person_id='holder',person_name='Position Holder',fit_score=80,summary='Recorded project evidence supports the position.',strengths=['Project delivery'],gaps=['Further evidence needed'],recommendation='Review project evidence.',beyond_jd_contributions=[dict(contribution='Built shared evaluation tooling beyond research duties.',value='Supports cross-team evaluation.',evidence_id='capability:0',evidence_quote='Built a shared evaluation tool for three teams.',source='capability',date=None)])]
      tables['person_role_fit'].append({**result[0],'role_id':spec['roleId']})
     else:
      rows=tables.get(spec['table'],[])
      for f in spec.get('filters',[]):
       if f['m']=='eq':rows=[row for row in rows if row.get(f['args'][0])==f['args'][1]]
      result=dict(data=rows,error=None,count=None)
      if spec['table']=='person_role_fit' and state['fail_reads']:result=dict(data=None,error={'message':'Fixture read failure'},count=None)
    await route.fulfill(json={'result':result,'context':{}},content_type='application/json')
   await page.route('**/_serverFn/**',mock)
   await page.route('**/__fixture',lambda route:route.fulfill(body='<html><body>Fixture setup</body></html>',content_type='text/html'))
   try:
    await page.goto('http://localhost:8080/__fixture',wait_until='domcontentloaded')
    await page.evaluate("localStorage.setItem('app-session-token','local-fixture-only');localStorage.setItem('app-lang','en')")
    await page.goto('http://localhost:8080/',wait_until='domcontentloaded')
    await expect(page.get_by_text('Senior AI Research Scientist',exact=True)).to_be_visible()
    await page.get_by_role('button',name='View role profile',exact=True).click()
    dialog=page.get_by_role('dialog',name='Senior AI Research Scientist',exact=True)
    await expect(dialog).to_be_visible()
    await dialog.get_by_text('AI-Assisted Assessment',exact=True).click()
    button=dialog.get_by_role('button',name='AI Person-Role Fit Analysis',exact=True)
    await expect(dialog.get_by_text(f"Match only this position's {1 if filled else 0} active holders.",exact=True)).to_be_visible()
    if filled:
     await expect(button).to_be_enabled()
     await button.click()
     await expect(dialog.locator('.card-glass').filter(has=page.get_by_text('Position Holder',exact=True)).get_by_text('Recorded project evidence supports the position.',exact=True)).to_be_visible()
     fit=dialog.locator('.card-glass').filter(has=page.get_by_role('heading',name='Beyond-JD Contributions',exact=True))
     await expect(fit.get_by_role('heading',name='Beyond-JD Contributions',exact=True)).to_be_visible()
     await expect(fit.get_by_text('Built shared evaluation tooling beyond research duties.',exact=True)).to_be_visible()
     await expect(fit.get_by_text('Fit 80%',exact=True)).to_be_visible()
     await fit.get_by_text('View evidence',exact=True).click()
     await expect(fit.get_by_text('Built a shared evaluation tool for three teams.',exact=True)).to_be_visible()
     await fit.screenshot(path=str(OUT/f'beyond-jd-{width}.png'))
     assert len(requests)==1 and requests[0]['roleId']==role['id'] and 'personId' not in requests[0]
     await expect(dialog.get_by_text('Other Person',exact=True)).to_have_count(0)
     await expect(dialog.get_by_text('Other person historical assessment.',exact=True)).to_have_count(0)
     await page.keyboard.press('Escape')
     await expect(dialog).to_be_hidden()
     await page.get_by_role('button',name='View role profile',exact=True).click()
     await expect(dialog).to_be_visible()
     await dialog.get_by_text('AI-Assisted Assessment',exact=True).click()
     fit=dialog.locator('.card-glass').filter(has=page.get_by_role('heading',name='Beyond-JD Contributions',exact=True))
     await expect(fit.get_by_text('Recorded project evidence supports the position.',exact=True)).to_be_visible()
     await page.reload(wait_until='domcontentloaded')
     await expect(page.get_by_text('Senior AI Research Scientist',exact=True)).to_be_visible()
     await page.get_by_role('button',name='View role profile',exact=True).click()
     await expect(dialog).to_be_visible()
     await dialog.get_by_text('AI-Assisted Assessment',exact=True).click()
     await expect(fit.get_by_text('Recorded project evidence supports the position.',exact=True)).to_be_visible()
     assert len(requests)==1,'reload must restore saved results without another AI request'
     await expect(fit.get_by_text('Supports cross-team evaluation.',exact=True)).to_be_visible()
     await expect(fit.get_by_text('Fit 80%',exact=True)).to_be_visible()
     state['fail_reads']=True
     await page.reload(wait_until='domcontentloaded')
     await expect(page.get_by_text('Senior AI Research Scientist',exact=True)).to_be_visible()
     await page.get_by_role('button',name='View role profile',exact=True).click()
     await expect(dialog).to_be_visible()
     await dialog.get_by_text('AI-Assisted Assessment',exact=True).click()
     await expect(dialog.get_by_role('alert')).to_contain_text('Unable to load saved analysis. Please retry.')
     state['fail_reads']=False
     await dialog.get_by_role('button',name='Retry',exact=True).click()
     await expect(fit.get_by_text('Recorded project evidence supports the position.',exact=True)).to_be_visible()
     await expect(dialog.get_by_role('alert')).to_have_count(0)
    else:
     await expect(button).to_be_disabled()
     assert requests==[]
    await dialog.screenshot(path=str(OUT/f'holders-{width}.png'))
    assert not errors,errors
    print(f'{width}: holder-only scope shown; '+('analysis, close/reopen, refresh recovery without AI rerun, historical exclusion and read-failure retry passed' if filled else 'empty role disabled without AI call'))
   except Exception:
    print('FAILED',page.url,errors);print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(OUT/'failure.png'));raise
   await context.close()
  context=await browser.new_context(viewport={'width':1280,'height':1800});page=await context.new_page()
  await page.goto('http://localhost:8080/',wait_until='domcontentloaded')
  try:
   await expect(page.get_by_role('textbox',name='邮箱',exact=True)).to_be_visible()
   print('Real app requires an app-owned session; live AI/save/readback remains unverified. No real records changed.')
  except Exception:
   print(await page.locator('body').aria_snapshot());raise
  await context.close()
  await browser.close()
asyncio.run(main())
