'use strict';

/**
 * Pesquisa de referência BOM (`docs/producao/PESQUISA_BOM_REFERENCIAS.md`,
 * item de backlog "Amarrar OP a revisão de BOM usada no momento correto do
 * fluxo produtivo"): `production_orders` nunca guardou qual BOM (revisão)
 * governou aquela ordem. `BomService.explodeBOM` sempre resolve "a BOM
 * ATIVA do produto" na hora da chamada — na liberação (reserva) e de novo
 * na conclusão (consumo/custo). Se alguém aprovar uma nova revisão de BOM
 * enquanto uma OP está `released`/`in_progress`, a reserva (feita com a
 * revisão antiga) e o consumo na conclusão (resolvido de novo, já com a
 * revisão nova) podem divergir em componentes e quantidades — um desvio
 * silencioso de custo e material que não aparece em nenhum log.
 *
 * `production_order_reservations` (migration `20260809-000026`, Gap G3) já
 * resolveu a metade da liberação/cancelamento (a quantidade reservada vem
 * da própria reserva persistida, não de reexplodir a BOM). Esta coluna
 * fecha a outra metade: `bom_id` é preenchido no momento em que a OP é
 * liberada (mesmo instante em que a reserva é criada) e a conclusão passa a
 * explodir ESSA BOM especificamente, não "a que estiver ativa agora".
 *
 * Nullable + SEM backfill, mesmo precedente de `20260806-000003`: não há
 * como inferir com segurança qual BOM uma OP já concluída/cancelada usou
 * historicamente (a explosão daquela época não ficou registrada em lugar
 * nenhum). OPs com `bom_id IS NULL` (todo o histórico anterior a esta
 * migration, e qualquer OP cuja liberação não encontrou BOM ativa) mantêm o
 * comportamento legado na conclusão: resolver a BOM ativa na hora.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('production_orders');
    if (!columns.bom_id) {
      await queryInterface.addColumn('production_orders', 'bom_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'bill_of_materials',
          key: 'id',
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
        comment: 'FK -> bill_of_materials.id. BOM (revisao) pinada no momento da liberacao da OP; conclusao explode esta BOM especifica, nao a "ativa" no momento. NULL = historico legado ou liberacao sem BOM ativa encontrada (fallback: resolve a ativa na hora, comportamento legado).',
      });
    }

    const indexes = await queryInterface.showIndex('production_orders');
    if (!indexes.some((i) => i.name === 'idx_production_orders_bom_id')) {
      await queryInterface.addIndex('production_orders', ['bom_id'], {
        name: 'idx_production_orders_bom_id',
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('production_orders', 'idx_production_orders_bom_id');
    await queryInterface.removeColumn('production_orders', 'bom_id');
  },
};
