const { Knex } = require('knex');

/**
 * @param {Knex} knex
 */
exports.up = async function(knex) {
  return knex.schema.createTable('expenses', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.decimal('amount', 10, 2).notNullable();
    table.string('category').notNullable();
    table.date('date').notNullable();
    table.text('notes');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['date']);
    table.index(['category']);
  });
};

/**
 * @param {Knex} knex
 */
exports.down = async function(knex) {
  return knex.schema.dropTable('expenses');
}
