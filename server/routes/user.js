import {Router} from 'express';
import {pool} from '../db.js';
import {auth} from '../middleware/auth.js';
const router=Router();
router.get('/me',auth,async(req,res)=>{
 const [[u]]=await pool.execute('SELECT id,username,email,balance_gh,created_at,is_admin FROM users WHERE id=?',[req.user.id]);
 if(!u)return res.status(404).json({message:'User not found.'});
 const [[r]]=await pool.execute("SELECT COALESCE(SUM(amount_gh),0) AS active_power FROM mining_rewards WHERE user_id=? AND starts_at<=NOW() AND expires_at>NOW()",[req.user.id]);
 const [[w]]=await pool.execute('SELECT COUNT(*) AS wins FROM game_wins WHERE user_id=?',[req.user.id]);
 res.json({...u,active_power:Number(r.active_power),wins:Number(w.wins)});
});
router.get('/rewards',auth,async(req,res)=>{
 const [rows]=await pool.execute('SELECT id,amount_gh,source,starts_at,expires_at FROM mining_rewards WHERE user_id=? ORDER BY created_at DESC LIMIT 30',[req.user.id]);res.json(rows);
});
router.get('/leaderboard',auth,async(req,res)=>{
 const [rows]=await pool.execute('SELECT username,COALESCE((SELECT SUM(amount_gh) FROM mining_rewards mr WHERE mr.user_id=u.id AND mr.expires_at>NOW()),0) AS power FROM users u ORDER BY power DESC LIMIT 20');res.json(rows);
});
export default router;
