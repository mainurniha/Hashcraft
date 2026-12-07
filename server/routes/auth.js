import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {pool} from '../db.js';
const router=Router();
const tokenFor=id=>jwt.sign({id},process.env.JWT_SECRET,{expiresIn:'30m',issuer:'hashcraft-api',audience:'hashcraft-client'});
router.post('/register',async(req,res)=>{
 const username=String(req.body.username||'').trim(),email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');
 if(!/^[A-Za-z0-9_]{3,40}$/.test(username))return res.status(400).json({message:'Username must be 3–40 letters, numbers or underscores.'});
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({message:'Enter a valid email.'});
 if(password.length<10||!/[A-Za-z]/.test(password)||!/[0-9]/.test(password))return res.status(400).json({message:'Use at least 10 characters with letters and numbers.'});
 try{const hash=await bcrypt.hash(password,12);const [r]=await pool.execute('INSERT INTO users(username,email,password_hash,balance_gh) VALUES(?,?,?,0)',[username,email,hash]);res.status(201).json({token:tokenFor(r.insertId)});}
 catch(e){if(e.code==='ER_DUP_ENTRY')return res.status(409).json({message:'Username or email already exists.'});console.error(e);res.status(500).json({message:'Could not create account.'});}
});
router.post('/login',async(req,res)=>{
 const email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');
 const [rows]=await pool.execute('SELECT id,password_hash,is_suspended FROM users WHERE email=?',[email]);
 if(!rows.length||!(await bcrypt.compare(password,rows[0].password_hash)))return res.status(401).json({message:'Email or password is incorrect.'});
 if(rows[0].is_suspended)return res.status(403).json({message:'This account is suspended.'});
 res.json({token:tokenFor(rows[0].id)});
});
export default router;
