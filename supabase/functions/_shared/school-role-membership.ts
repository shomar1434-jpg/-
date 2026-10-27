// RL248: explicit school memberships override legacy profile flags.
export function canonicalSchoolRole(value:unknown):string{
 const role=String(value||'').trim().toLowerCase();
 if(['manager','owner','school_manager','principal','leadership','مدير','مديرة','مدير المدرسة','مديرة المدرسة'].includes(role))return 'manager';
 if(['agent','deputy','vice','wakil','agency','وكيل','وكيلة'].includes(role))return 'agent';
 if(['teacher','performance','معلم','معلمة'].includes(role))return 'teacher';
 return role;
}
export function hasExplicitSchoolRole(rows:any[],schoolId:string,userId:string,role:string):boolean{
 return (rows||[]).some(m=>String(m.school_id)===String(schoolId)&&String(m.user_id)===String(userId)&&canonicalSchoolRole(m.role)===canonicalSchoolRole(role));
}
export function hasAnySchoolMembership(rows:any[],schoolId:string,userId:string):boolean{
 return (rows||[]).some(m=>String(m.school_id)===String(schoolId)&&String(m.user_id)===String(userId));
}
export function hasActiveSchoolRole(rows:any[],schoolId:string,userId:string,role:string):boolean{
 return (rows||[]).some(m=>String(m.school_id)===String(schoolId)&&String(m.user_id)===String(userId)&&canonicalSchoolRole(m.role)===canonicalSchoolRole(role)&&String(m.status).toLowerCase()==='active');
}
export function statusChangeMemberships(rows:any[],identity:any,schoolId:string,status:string):any[]{
 const same=(rows||[]).filter(m=>String(m.school_id)===String(schoolId)&&String(m.user_id)===String(identity.id));
 const current=same.filter(m=>String(m.status).toLowerCase()!=='deleted');
 if(current.length)return current;
 // Only an explicit manager activation may restore the same deleted role ID.
 if(status!=='active'||String(identity.school_id)!==String(schoolId))return [];
 const previous=same.filter(m=>String(m.status).toLowerCase()==='deleted'&&canonicalSchoolRole(m.role)===canonicalSchoolRole(identity.role));
 if(previous.length>1)throw new Error('MEMBERSHIP_REACTIVATION_AMBIGUOUS');
 return previous;
}

