exports.up = (pgm) => {
  pgm.createExtension('pgcrypto', { ifNotExists: true });

  pgm.createTable('users', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    name: { type: 'varchar(255)', notNull: true },
    email: { type: 'varchar(255)', notNull: true, unique: true },
  });

  pgm.createTable('tickets', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    title: { type: 'varchar(255)', notNull: true },
    description: { type: 'text', notNull: true },
    priority: { type: 'varchar(20)', notNull: true },
    status: { type: 'varchar(20)', notNull: true, default: 'Open' },
    assigned_to: { type: 'uuid', references: 'users', onDelete: 'SET NULL' },
    created_by: { type: 'uuid', notNull: true, references: 'users', onDelete: 'RESTRICT' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });

  pgm.createTable('comments', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    ticket_id: { type: 'uuid', notNull: true, references: 'tickets', onDelete: 'CASCADE' },
    message: { type: 'text', notNull: true },
    created_by: { type: 'uuid', notNull: true, references: 'users', onDelete: 'RESTRICT' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });

  pgm.addConstraint('tickets', 'tickets_priority_check', {
    check: "priority IN ('Low', 'Medium', 'High')",
  });

  pgm.addConstraint('tickets', 'tickets_status_check', {
    check: "status IN ('Open', 'In Progress', 'Resolved', 'Closed', 'Cancelled')",
  });

  pgm.createIndex('tickets', 'status');
  pgm.createIndex('comments', 'ticket_id');
};

exports.down = (pgm) => {
  pgm.dropTable('comments');
  pgm.dropTable('tickets');
  pgm.dropTable('users');
};
