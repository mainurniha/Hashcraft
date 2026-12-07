const API=import.meta.env.VITE_API_URL||'http://localhost:4000/api';
export function getToken(){return localStorage.getItem('hc_token');}
export function setToken(t){t?localStorage.setItem('hc_token',t):localStorage.removeItem('hc_token');}
export async function api(path,options={}){
 const headers={'Content-Type':'application/json',...(options.headers||{})};
 if(getToken())headers.Authorization=`Bearer ${getToken()}`;
 const res=await fetch(`${API}${path}`,{...options,headers});
 const data=await res.json().catch(()=>({message:'Unexpected server response'}));
 if(!res.ok)throw new Error(data.message||'Request failed');return data;
}
