import jwt from 'jsonwebtoken';
export function auth(req,res,next){
 const header=req.headers.authorization||''; const token=header.startsWith('Bearer ')?header.slice(7):null;
 if(!token)return res.status(401).json({message:'Please login first.'});
 try{req.user=jwt.verify(token,process.env.JWT_SECRET,{issuer:'hashcraft-api',audience:'hashcraft-client'});next();}
 catch{return res.status(401).json({message:'Session expired. Please login again.'});}
}
export async function adminOnly(req,res,next){
 try{const {pool}=await import('../db.js');const [[u]]=await pool.execute('SELECT is_admin,is_suspended FROM users WHERE id=?',[req.user.id]);
 if(!u||!u.is_admin||u.is_suspended)return res.status(403).json({message:'Admin access required.'});next();}
 catch(e){next(e);}
}
