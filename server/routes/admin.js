import {Router} from 'express';
import {pool} from '../db.js';
import {auth,adminOnly} from '../middleware/auth.js';
const router=Router(); router.use(auth,adminOnly);
router.get('/overview',async(req,res)=>{
 const [[stats]]=await pool.query('SELECT (SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM users WHERE is_suspended=1) suspended,(SELECT COUNT(*) FROM game_wins) wins,(SELECT COUNT(*) FROM security_events WHERE severity=\'high\' AND created_at>DATE_SUB(NOW(),INTERVAL 24 HOUR)) high_events');
 const [users]=await pool.query('SELECT id,username,email,is_admin,is_suspended,created_at FROM users ORDER BY created_at DESC LIMIT 100');
 const [events]=await pool.query('SELECT id,user_id,event_type,severity,details,created_at FROM security_events ORDER BY created_at DESC LIMIT 50');
 res.json({stats,users,events});
});
router.patch('/users/:id/status',async(req,res)=>{
 const id=Number(req.params.id),suspended=Boolean(req.body.suspended);
 if(!Number.isSafeInteger(id)||id===req.user.id)return res.status(400).json({message:'Invalid target user.'});
 await pool.execute('UPDATE users SET is_suspended=? WHERE id=?',[suspended?1:0,id]);
 await pool.execute('INSERT INTO security_events(user_id,event_type,severity,details) VALUES(?,?,?,?)',[req.user.id,'admin_user_status_change','medium',JSON.stringify({targetUserId:id,suspended})]);
 res.json({message:suspended?'User suspended.':'User activated.'});
});
export default router;
