import asyncio,json
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright,expect
OUT=Path(__file__).parent
expect.set_options(timeout=15000)
P='00000000-0000-4000-8000-000000000010'
R='00000000-0000-4000-8000-000000000001'
R2='00000000-0000-4000-8000-000000000002'
role=dict(id=R,direction_id='fixture-direction',title='Research Scientist',description='Develop validated research systems.',level_min=5,level_max=7,target_count=1,criticality='critical',sort_order=0,archived=False,domains=[],knowledge=[],leadership=[],experience=[],skills=[dict(skill='Research',level='Advanced',priority='High'),dict(skill='Architecture',level='Expert',priority='Medium'),dict(skill='Delivery',level='Advanced',priority='High')],kpa=None,recommended_action=[],job_family='AI Research',seniority='Senior',department='Research Lab',location='Zurich',position_type='Individual Contributor',position_status='Active',expected_outcomes_6m=['Deliver a validated prototype.'],expected_outcomes_12m=['Publish reproducible results.'],assessment_dimensions=['Research quality'])
other={**role,'id':R2,'title':'Research Lead','skills':[dict(skill='Research',level='Expert',priority='High')]}
def decode(n):
 if n['t']==10: return dict(zip(n['p']['k'],map(decode,n['p']['v'])))
 if n['t']==9: return list(map(decode,n['a']))
 if n['t']==2: return {0:None,1:None,2:True,3:False}.get(n.get('s'))
 return n.get('s')
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  for width,height,account in [(1280,1800,'owner'),(390,844,'owner'),(855,756,'hr'),(855,756,'manager')]:
   person=dict(id=P,org_id='fixture-org',name='Fixture Researcher',role_id=R,level=6,status='onboard',archived=False,note=None,importance='auto',is_leader=False,readiness='unknown',attrition_risk='unknown',prior_experience=[],assessed_skills=[],tags=[],contract_type='employee',org_node_id='fixture-team')
   tables={'orgs':[dict(id='fixture-org',name='Fixture Lab')],'directions':[dict(id='fixture-direction',org_id='fixture-org',title='AI Research',description='',sort_order=0,archived=False)],'roles':[role],'people':[person],'org_nodes':[dict(id='fixture-lab',parent_id=None,name='Research Lab',type='lab',archived=False,sort_order=0),dict(id='fixture-team',parent_id='fixture-lab',name='Research Team',type='team',archived=False,sort_order=0)],'person_milestones':[dict(id='milestone',person_id=P,kind='award',title='Prototype award',detail='Original achievement description',issuer='Research Lab',effective_on='2026-12-01',created_at='2026-12-01T00:00:00Z')],'performance_records':[dict(id='performance',person_id=P,period='2026',rating='meets',summary='Original performance summary',highlights='Original project result',improvements='Original development point',reviewer='Team Lead',created_at='2026-12-01T00:00:00Z',recorded_on='2026-12-01')],'person_role_fit':[]}
   writes=[];errors=[]
   context=await browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
   page=await context.new_page()
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda m:m.type=='error' and print('CONSOLE:',m.text))
   async def mock(route):
    req=route.request
    if req.method=='GET' and urlparse(req.url).path.endswith('05d540c91ea9147d57c434f81d698c2e3ff5d23ba136ebab060a4513339a2b8c'):
     result=dict(id='fixture-user',email='fixture@example.invalid',name='Fixture Account',role=account,scope_node_ids=['fixture-lab'] if account=='manager' else [],status='active',must_change_password=False)
    elif req.method=='GET':result=[]
    else:
     spec=decode(json.loads(req.post_data)['t'])['data'];table=spec['table'];data=tables.get(table,[])
     for f in spec.get('filters',[]):
      if f['m']=='eq':data=[x for x in data if x.get(f['args'][0])==f['args'][1]]
     if spec['op']=='update':
      writes.append(spec)
      for x in data:x.update(spec['payload'])
     elif spec['op']=='insert':
      writes.append(spec)
      if table in tables:tables[table].append(dict(id='new-'+str(len(writes)),**spec['payload']))
     if spec.get('single'):data=data[0] if data else None
     result=dict(data=data,error=None,count=None)
    await route.fulfill(json={'result':result,'context':{}},content_type='application/json')
   await page.route('**/_serverFn/**',mock)
   await page.route('**/__fixture',lambda route:route.fulfill(body='<html><body>Fixture setup</body></html>',content_type='text/html'))
   try:
    await page.goto('http://localhost:8080/__fixture',wait_until='domcontentloaded')
    await page.evaluate("localStorage.setItem('app-session-token','local-fixture-only');localStorage.setItem('app-lang','en')")
    await page.goto(f'http://localhost:8080/people/{P}?profile=achievements',wait_until='domcontentloaded')
    career=page.locator('.card-glass').filter(has=page.get_by_role('heading',name='Career Profile',exact=True))
    panel=career.get_by_role('tabpanel',name='Achievements',exact=True)
    await expect(panel.get_by_text('Original achievement description',exact=True)).to_be_visible()
    await expect(panel.get_by_text('Original performance summary',exact=True)).to_be_visible()
    await expect(career.get_by_role('tab',name='Position Match',exact=True)).to_have_count(0)
    if account in ['owner','hr']:
     await panel.get_by_role('button',name='Edit achievement: Prototype award',exact=True).click()
     await expect(panel.get_by_role('textbox',name='Title',exact=True)).to_have_value('Prototype award')
     await panel.get_by_role('textbox',name='Title',exact=True).fill('Research award')
     await panel.get_by_role('textbox',name='Detail',exact=True).fill('Validated prototype with reproducible research results.')
     await panel.get_by_role('button',name='Save',exact=True).filter(visible=True).click()
     await expect(panel.get_by_text('Validated prototype with reproducible research results.',exact=True)).to_be_visible()
     updates=[x for x in writes if x['table']=='person_milestones'];assert len(updates)==1 and updates[0]['op']=='update'
     assert len(tables['person_milestones'])==1
     assert {f['args'][0]:f['args'][1] for f in updates[0]['filters']}=={'id':'milestone','person_id':P}
     await panel.get_by_role('button',name='Edit achievement: Research award',exact=True).click()
     await panel.get_by_role('textbox',name='Detail',exact=True).fill('Discard this draft')
     await panel.get_by_role('button',name='Cancel',exact=True).filter(visible=True).click()
     await expect(panel.get_by_text('Discard this draft',exact=True)).to_have_count(0)
     await panel.get_by_role('button',name='Edit achievement: Research award',exact=True).click()
     await expect(panel.get_by_role('textbox',name='Detail',exact=True)).to_have_value('Validated prototype with reproducible research results.')
     await panel.get_by_role('button',name='Cancel',exact=True).filter(visible=True).click()
    else:await expect(panel.get_by_role('button',name='Edit achievement: Prototype award',exact=True)).to_have_count(0)
    if account in ['owner','manager']:
     await panel.get_by_role('button',name='Edit performance: 2026',exact=True).click()
     await expect(panel.get_by_role('textbox',name='Summary',exact=True)).to_have_value('Original performance summary')
     await panel.get_by_role('textbox',name='Summary',exact=True).fill('Delivered a reproducible research prototype.')
     await panel.get_by_role('textbox',name='Highlights',exact=True).fill('Validated three experimental outcomes.')
     await panel.get_by_role('textbox',name='To improve',exact=True).fill('Extend team knowledge sharing.')
     await panel.get_by_role('button',name='Save',exact=True).filter(visible=True).click()
     await expect(panel.get_by_text('Delivered a reproducible research prototype.',exact=True)).to_be_visible()
     updates=[x for x in writes if x['table']=='performance_records'];assert len(updates)==1 and updates[0]['op']=='update'
     assert updates[0]['payload']['highlights']=='Validated three experimental outcomes.' and updates[0]['payload']['rating']=='meets'
     assert len(tables['performance_records'])==1
     assert {f['args'][0]:f['args'][1] for f in updates[0]['filters']}=={'id':'performance','person_id':P}
     await page.get_by_role('tab',name='Performance',exact=True).click()
     manager=page.get_by_role('tabpanel',name='Performance',exact=True)
     await expect(manager.get_by_text('Delivered a reproducible research prototype.',exact=True)).to_be_visible()
     await manager.get_by_role('button',name='Edit performance: 2026',exact=True).click()
     await expect(manager.get_by_role('textbox',name='Highlights',exact=True)).to_have_value('Validated three experimental outcomes.')
     await manager.get_by_role('button',name='Cancel',exact=True).filter(visible=True).click()
     await panel.locator('section').filter(has=page.get_by_role('heading',name='Performance History',exact=True)).get_by_role('button',name='Add record',exact=True).click()
     await expect(panel.get_by_role('textbox',name='Summary',exact=True)).to_have_value('')
     await panel.get_by_role('button',name='Cancel',exact=True).filter(visible=True).click()
    else:await expect(panel.get_by_role('button',name='Edit performance: 2026',exact=True)).to_have_count(0)
    await page.reload(wait_until='domcontentloaded')
    await expect(panel.get_by_text('Validated prototype with reproducible research results.' if account in ['owner','hr'] else 'Original achievement description',exact=True)).to_be_visible()
    await panel.screenshot(path=str(OUT/f'achievements-{width}-{account}.png'))
    await career.get_by_role('tab',name='Experience',exact=True).click()
    await expect(career.get_by_role('tabpanel',name='Experience',exact=True)).to_be_visible()
    await career.get_by_role('tab',name='Overview',exact=True).click()
    await expect(career.get_by_role('tabpanel',name='Overview',exact=True)).to_be_visible()
    await page.goto(f'http://localhost:8080/people/{P}?profile=match&matchRole={R2}',wait_until='domcontentloaded')
    await expect(career.get_by_role('tabpanel',name='Overview',exact=True)).to_be_visible()
    await expect(career.get_by_role('tab',name='Position Match',exact=True)).to_have_count(0)
    assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'),'overflow'
    assert not errors,errors
    print(f'{width} {account}: editable text, record updates without duplication, cancel, reload and permission presentation passed')
   except Exception:
    print('FAILED',page.url,errors);print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(OUT/'failure.png'));raise
   await context.close()
  context=await browser.new_context(viewport={'width':1280,'height':1800});page=await context.new_page()
  await page.goto(f'http://localhost:8080/people/{P}?profile=achievements',wait_until='domcontentloaded')
  try:
   await expect(page.get_by_role('textbox',name='邮箱',exact=True)).to_be_visible()
   print('Actual app requires an app-owned session; live save/readback not tested and no real records changed.')
  except Exception:
   print(await page.locator('body').aria_snapshot());raise
  await browser.close()
asyncio.run(main())
