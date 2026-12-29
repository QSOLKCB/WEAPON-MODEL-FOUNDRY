// The clients and Workbench inspector accept the same named parts and optics.
export function profilesFor(app){
  const profiles={};
  for(const [family,spec] of Object.entries(app.catalogue)){
    const rigs={};
    for(const optic of Object.keys(spec.choices.optic))
      rigs[optic]=app.viewRig({spec,optic},app.defaultView());
    const slots=[...spec.base.map(k=>[k]),...Object.values(spec.choices).map(Object.keys)];
    profiles[family+'-'+spec.series]={slots,parts:[...slots.flat(),...(spec.badges??[])],rigs};
  }
  return profiles;
}
