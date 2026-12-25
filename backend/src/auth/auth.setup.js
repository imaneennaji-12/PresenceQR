import express from 'express'
import session from 'express-session'
import connectPg from 'connect-pg-simple'
import pool from '../config/database.js'
import authRoutes from './auth.routes.js'

export default function brancherAuth(app) {
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET manque dans .env')
  const PgStore = connectPg(session)
  app.use(express.json({ limit: '10kb' }))
  app.use(session({
    store: new PgStore({ pool }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    // secure: false car l'école utilise HTTP
    cookie: { httpOnly: true, sameSite: 'lax', secure: false },
  }))
  app.use('/api/auth', authRoutes)
}
