import {Router} from 'express';
import {pool} from '../db.js';
import {auth} from '../middleware/auth.js';
const router=Router();
router.get('/tasks',auth,async(req,res)=>{const [rows]=await pool.execute('SELECT id,title,description,reward_gh FROM tasks WHERE active=1 ORDER BY id');res.json(rows);});
router.get('/transactions',auth,async(req,res)=>{const [rows]=await pool.execute('SELECT id,type,amount_gh,note,created_at FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 50',[req.user.id]);res.json(rows);});
export default router;
