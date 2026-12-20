import {sqliteTable,text} from 'drizzle-orm/sqlite-core'
export const saves=sqliteTable('saves',{key:text('key').primaryKey(),payload:text('payload').notNull()})

import {integer,index} from 'drizzle-orm/sqlite-core'
export const officers=sqliteTable('officers',{
 id:text('id').primaryKey(), login:text('login').notNull().unique(), name:text('name').notNull(),
 salt:text('salt').notNull(), verifier:text('verifier').notNull(), access:text('access').notNull(),
 payload:text('payload').notNull(), rev:integer('rev').notNull().default(0)
})
export const shifts=sqliteTable('shifts',{
 digest:text('digest').primaryKey(), officer:text('officer').notNull(), audience:text('audience').notNull(),expires:integer('expires').notNull()
})
export const gates=sqliteTable('gates',{key:text('key').primaryKey(),since:integer('since').notNull(),hits:integer('hits').notNull()})
export const links=sqliteTable('links',{
 pair:text('pair').primaryKey(),outgoing:integer('outgoing').notNull().default(0),incoming:integer('incoming').notNull().default(0),sender:text('sender').notNull(),receiver:text('receiver').notNull(),accepted:integer('accepted').notNull().default(0)
},t=>[index('link_to').on(t.receiver),index('link_from').on(t.sender)])
export const letters=sqliteTable('letters',{
 id:integer('id').primaryKey({autoIncrement:true}),pair:text('pair').notNull(),author:text('author').notNull(),
 asset:text('asset'),filename:text('filename'),body:text('body').notNull(),sent:integer('sent').notNull(),seen:integer('seen').notNull().default(0)
},t=>[index('chat_history').on(t.pair,t.id)])
export const board=sqliteTable('board',{
 id:integer('id').primaryKey({autoIncrement:true}),thread:integer('thread').notNull(),author:text('author').notNull(),
 title:text('title').notNull(),asset:text('asset'),filename:text('filename'),body:text('body').notNull(),sent:integer('sent').notNull()
},t=>[index('discussion').on(t.thread,t.id)])

export const attachments=sqliteTable('attachments',{
 id:text('id').primaryKey(),mime:text('mime').notNull(),content:text('content').notNull()
})
export const clips=sqliteTable('clips',{
 key:text('key').primaryKey(),owner:text('owner').notNull(),post:integer('post').notNull(),
 name:text('name').notNull(),title:text('title').notNull(),body:text('body').notNull(),saved:integer('saved').notNull()
},t=>[index('clipping_history').on(t.owner,t.saved)])
export const tributes=sqliteTable('tributes',{
 id:integer('id').primaryKey({autoIncrement:true}),author:text('author').notNull(),
 body:text('body').notNull(),sent:integer('sent').notNull(),edited:integer('edited').notNull().default(0)
},t=>[index('tribute_by_author').on(t.author,t.id)])
