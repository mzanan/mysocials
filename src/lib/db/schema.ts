import { relations, sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const NOW_ISO = sql`to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' })

const createdAt = () => text('created_at').notNull().default(NOW_ISO)

const updatedAt = () =>
  text('updated_at')
    .notNull()
    .default(NOW_ISO)
    .$onUpdate(() => new Date().toISOString())

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('user'),
  banned: boolean('banned').notNull().default(false),
  banReason: text('banReason'),
  banExpires: at('banExpires'),
  createdAt: at('createdAt').notNull(),
  updatedAt: at('updatedAt').notNull(),
})

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: at('expiresAt').notNull(),
    token: text('token').notNull().unique(),
    createdAt: at('createdAt').notNull(),
    updatedAt: at('updatedAt').notNull(),
    ipAddress: text('ipAddress'),
    userAgent: text('userAgent'),
    userId: text('userId')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    impersonatedBy: text('impersonatedBy'),
  },
  (t) => [index('session_user_idx').on(t.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('accountId').notNull(),
    providerId: text('providerId').notNull(),
    userId: text('userId')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('accessToken'),
    refreshToken: text('refreshToken'),
    idToken: text('idToken'),
    accessTokenExpiresAt: at('accessTokenExpiresAt'),
    refreshTokenExpiresAt: at('refreshTokenExpiresAt'),
    scope: text('scope'),
    password: text('password'),
    createdAt: at('createdAt').notNull(),
    updatedAt: at('updatedAt').notNull(),
  },
  (t) => [index('account_user_idx').on(t.userId)],
)

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: at('expiresAt').notNull(),
    createdAt: at('createdAt').notNull(),
    updatedAt: at('updatedAt').notNull(),
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
)

export const rate_limits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  window_start: bigint('window_start', { mode: 'number' }).notNull(),
})

export const profiles = pgTable(
  'profiles',
  {
    user_id: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    username: text('username').notNull(),
    display_name: text('display_name'),
    avatar_url: text('avatar_url'),
    avatar_key: text('avatar_key'),
    bio: text('bio'),
    accent: text('accent').notNull().default('#a78bfa'),
    theme: text('theme', { enum: ['dark', 'light'] })
      .notNull()
      .default('dark'),
    published: boolean('published').notNull().default(false),
    hide_from_search: boolean('hide_from_search').notNull().default(false),
    subscription_status: text('subscription_status', {
      enum: ['active', 'canceled', 'past_due', 'revoked'],
    }),
    subscription_id: text('subscription_id'),
    polar_customer_id: text('polar_customer_id'),
    subscription_current_period_end: at('subscription_current_period_end'),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [uniqueIndex('profiles_username_uniq').on(sql`lower(${t.username})`)],
)

export const tabs = pgTable(
  'tabs',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    user_id: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    type: text('type', { enum: ['grid', 'video'] })
      .notNull()
      .default('grid'),
    position: integer('position').notNull().default(0),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [
    index('tabs_user_position_idx').on(t.user_id, t.position),
    unique('tabs_id_user_uniq').on(t.id, t.user_id),
  ],
)

export const media = pgTable(
  'media',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    user_id: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    tab_id: text('tab_id').notNull(),
    kind: text('kind', { enum: ['image', 'video'] })
      .notNull()
      .default('image'),
    r2_key: text('r2_key').notNull(),
    url: text('url').notNull(),
    width: integer('width'),
    height: integer('height'),
    poster_key: text('poster_key'),
    poster_url: text('poster_url'),
    position: integer('position').notNull().default(0),
    created_at: createdAt(),
  },
  (t) => [
    index('media_tab_position_idx').on(t.tab_id, t.position),
    index('media_user_kind_idx').on(t.user_id, t.kind),
    foreignKey({
      name: 'media_tab_owner_fk',
      columns: [t.tab_id, t.user_id],
      foreignColumns: [tabs.id, tabs.user_id],
    }).onDelete('cascade'),
  ],
)

export const links = pgTable(
  'links',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    user_id: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    tab_id: text('tab_id'),
    network: text('network'),
    handle: text('handle'),
    title: text('title').notNull(),
    url: text('url').notNull(),
    icon: text('icon'),
    icon_url: text('icon_url'),
    position: integer('position').notNull().default(0),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [
    index('links_user_position_idx').on(t.user_id, t.position),
    index('links_tab_idx').on(t.tab_id),
    foreignKey({
      name: 'links_tab_owner_fk',
      columns: [t.tab_id, t.user_id],
      foreignColumns: [tabs.id, tabs.user_id],
    }).onDelete('cascade'),
  ],
)

export const ig_connections = pgTable(
  'ig_connections',
  {
    user_id: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    ig_user_id: text('ig_user_id').notNull(),
    username: text('username'),
    access_token: text('access_token').notNull(),
    token_expires_at: at('token_expires_at'),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index('ig_connections_ig_user_idx').on(t.ig_user_id)],
)

export const import_jobs = pgTable(
  'import_jobs',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    tab_id: text('tab_id').notNull(),
    source: text('source', { enum: ['instagram'] }).notNull(),
    status: text('status', { enum: ['pending', 'running', 'processing', 'done', 'failed'] })
      .notNull()
      .default('pending'),
    pending_items: text('pending_items'),
    total: integer('total').notNull().default(0),
    imported: integer('imported').notNull().default(0),
    error: text('error'),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [
    index('import_jobs_user_status_idx').on(t.user_id, t.status),
    foreignKey({
      name: 'import_jobs_tab_owner_fk',
      columns: [t.tab_id, t.user_id],
      foreignColumns: [tabs.id, tabs.user_id],
    }).onDelete('cascade'),
  ],
)

export const userRelations = relations(user, ({ one }) => ({
  profile: one(profiles, { fields: [user.id], references: [profiles.user_id] }),
}))

export const profilesRelations = relations(profiles, ({ one, many }) => ({
  user: one(user, { fields: [profiles.user_id], references: [user.id] }),
  tabs: many(tabs),
  links: many(links),
}))

export const tabsRelations = relations(tabs, ({ one, many }) => ({
  profile: one(profiles, { fields: [tabs.user_id], references: [profiles.user_id] }),
  media: many(media),
  links: many(links),
}))

export const mediaRelations = relations(media, ({ one }) => ({
  tab: one(tabs, { fields: [media.tab_id], references: [tabs.id] }),
}))

export const linksRelations = relations(links, ({ one }) => ({
  profile: one(profiles, { fields: [links.user_id], references: [profiles.user_id] }),
  tab: one(tabs, { fields: [links.tab_id], references: [tabs.id] }),
}))
