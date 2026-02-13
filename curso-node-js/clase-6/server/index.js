import express from 'express'
import logger from 'morgan'
import dotenv from 'dotenv'
import Database from 'better-sqlite3'
import { Server } from 'socket.io'
import { createServer } from 'node:http'

dotenv.config()

const port = process.env.PORT ?? 3000
const app = express()
const server = createServer(app)
const io = new Server(server, {
  connectionStateRecovery: {}
})

const db = new Database('chat.db')

db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT,
    user TEXT
  )
`)

 //db.exec('DELETE FROM messages') 

io.on('connection', (socket) => {
  socket.on('chat message', (msg) => {
    const username = socket.handshake.auth.username ?? 'anonymous'
    try {
      const stmt = db.prepare('INSERT INTO messages (content, user) VALUES (?, ?)')
      const result = stmt.run(msg, username)
      io.emit('chat message', msg, result.lastInsertRowid.toString(), username)
    } catch (e) {
      console.error(e)
    }
  })

  if (!socket.recovered) {
    try {
      const serverOffset = socket.handshake.auth.serverOffset ?? 0
      const stmt = db.prepare('SELECT id, content, user FROM messages WHERE id > ?')
      const rows = stmt.all(serverOffset)
      rows.forEach(row => {
        socket.emit('chat message', row.content, row.id.toString(), row.user)
      })
    } catch (e) {
      console.error(e)
    }
  }
})

app.use(logger('dev'))

app.get('/', (req, res) => {

  res.sendFile(process.cwd() + '/clase-6/client/index.html')
})

server.listen(port, () => {
  console.log(`Server running on port ${port}`)
})

//http://localhost:3000