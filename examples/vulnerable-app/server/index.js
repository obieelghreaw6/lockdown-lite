const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(require('express-session')({ secret: 'keyboard-cat-9f3a', cookie: { httpOnly: false, secure: false } }));
const adminPassword = 'letmein2024';
app.post('/api/convert', (req, res) => {
  exec(`ffmpeg -i ${req.body.file} out.mp4`, () => res.send('done'));
});
app.get('/public', (req, res) => { res.setHeader('Access-Control-Allow-Origin', '*'); res.json({ ok: true }); });
app.get('/calc', (req, res) => res.send(String(eval(req.query.expr))));
app.listen(3000);
