import {Router} from 'express';
import crypto from 'node:crypto';
import {pool} from '../db.js';
import {auth} from '../middleware/auth.js';
const router=Router();
const hash=v=>crypto.createHash('sha256').update(String(v||'')).digest('hex');
const event=async(userId,type,severity,details,ip)=>pool.execute(
 'INSERT INTO security_events(user_id,event_type,severity,details,ip_hash) VALUES(?,?,?,?,?)',
 [userId,type,severity,JSON.stringify(details||{}),hash(ip)]
);
router.post('/flappy-hash/start',auth,async(req,res)=>{
 const id=crypto.randomUUID();
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [[u]]=await conn.execute('SELECT is_suspended FROM users WHERE id=? FOR UPDATE',[req.user.id]);
  if(!u||u.is_suspended){await conn.rollback();return res.status(403).json({message:'Account is unavailable.'});}
  const [recent]=await conn.execute("SELECT id FROM game_sessions WHERE user_id=? AND created_at>DATE_SUB(NOW(),INTERVAL 20 SECOND) LIMIT 1",[req.user.id]);
  if(recent.length){await conn.rollback();return res.status(429).json({message:'Please wait before starting another game.'});}
  await conn.execute("INSERT INTO game_sessions(id,user_id,game_code,status,started_at,expires_at,ip_hash,user_agent_hash) VALUES(?,?,?,'active',UTC_TIMESTAMP(3),DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 6 MINUTE),?,?)",
   [id,req.user.id,'flappy-hash',hash(req.ip),hash(req.get('user-agent'))]);
  await conn.commit();
  res.status(201).json({sessionId:id,startedAt:Date.now(),expiresInSeconds:360});
 }catch(e){await conn.rollback().catch(()=>{});console.error(e);res.status(500).json({message:'Could not start game.'});}
 finally{conn.release();}
});
router.post('/flappy-hash/complete',auth,async(req,res)=>{
 const {sessionId,gateTimes}=req.body||{};
 if(typeof sessionId!=='string'||!Array.isArray(gateTimes)||gateTimes.length!==18||gateTimes.some(v=>!Number.isFinite(v)))
  return res.status(422).json({message:'Invalid game proof. No reward was issued.'});
 const times=gateTimes.map(Number); const total=times[17];
 const intervals=times.map((v,i)=>i?v-times[i-1]:v);
 if(times[0]<1000||total<18000||total>360000||intervals.some(v=>v<900||v>45000)||times.some((v,i)=>i&&v<=times[i-1])){
  await event(req.user.id,'invalid_game_timing','high',{sessionId},req.ip).catch(()=>{});
  return res.status(422).json({message:'Game timing failed server validation. No reward was issued.'});
 }
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [sessions]=await conn.execute('SELECT *, (expires_at>UTC_TIMESTAMP(3)) AS session_valid, (TIMESTAMPDIFF(MICROSECOND,started_at,UTC_TIMESTAMP(3))/1000) AS elapsed_ms FROM game_sessions WHERE id=? AND user_id=? FOR UPDATE',[sessionId,req.user.id]);
  if(!sessions.length||sessions[0].status!=='active'){
   await conn.rollback(); await event(req.user.id,'game_replay_or_missing_session','high',{sessionId},req.ip).catch(()=>{});
   return res.status(409).json({message:'Game session is invalid or already used.'});
  }
  const s=sessions[0];
  if(!s.session_valid||total<18000||total>360000||total>Number(s.elapsed_ms)+2500){
   await conn.execute("UPDATE game_sessions SET status='rejected' WHERE id=?",[sessionId]);
   await conn.commit(); await event(req.user.id,'expired_or_impossible_game','high',{sessionId},req.ip).catch(()=>{});
   return res.status(422).json({message:'Game session expired or timing is impossible. No reward was issued.'});
  }
  const [wins]=await conn.execute('SELECT id FROM game_wins WHERE user_id=? AND created_at>DATE_SUB(NOW(),INTERVAL 30 SECOND) LIMIT 1 FOR UPDATE',[req.user.id]);
  if(wins.length){await conn.rollback();return res.status(429).json({message:'Reward cooldown active. Please wait.'});}
  await conn.execute("UPDATE game_sessions SET status='completed',completed_at=UTC_TIMESTAMP(3),gate_times=? WHERE id=?",[JSON.stringify(times),sessionId]);
  await conn.execute('INSERT INTO game_wins(user_id,game_code,score,reward_gh) VALUES(?,?,?,?)',[req.user.id,'flappy-hash',180,180]);
  await conn.execute("INSERT INTO mining_rewards(user_id,amount_gh,source,starts_at,expires_at) VALUES(?,180,'game_win',UTC_TIMESTAMP(),DATE_ADD(UTC_TIMESTAMP(),INTERVAL 12 HOUR))",[req.user.id]);
  await conn.execute('INSERT INTO transactions(user_id,type,amount_gh,note) VALUES(?,?,?,?)',[req.user.id,'game_reward',180,'Flappy Hash victory · 12 hour mining boost']);
  await conn.commit(); res.json({message:'Victory! 180 GH mining boost activated for 12 hours.'});
 }catch(e){await conn.rollback();console.error(e);res.status(500).json({message:'Reward could not be saved.'});}
 finally{conn.release();}
});
export default router;
