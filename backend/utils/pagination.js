import { Op } from "sequelize";

export function getListOptions(
  query,
  { sortFields = [], searchFields = [], defaultSort = "createdAt" } = {},
) {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const itemsPerPage = Math.min(Math.max(parseInt(query.itemsPerPage) || 10, 1), 100);
  let sort = typeof query.sort === "string" ? query.sort : defaultSort;
  if (!sortFields.includes(sort.replace("-", ""))) {
    sort = defaultSort;
  }
  const where = {};
  if (typeof query.q === "string" && query.q.trim() !== "" && searchFields.length > 0) {
    where[Op.or] = searchFields.map((field) => ({
      [field]: { [Op.iLike]: `%${query.q.trim()}%` },
    }));
  }
  return {
    page,
    itemsPerPage,
    options: {
      where,
      order: [[sort.replace("-", ""), sort.startsWith("-") ? "DESC" : "ASC"]],
      limit: itemsPerPage,
      offset: (page - 1) * itemsPerPage,
    },
  };
}

export function toPage(result, page, itemsPerPage) {
  return {
    items: result.rows,
    total: result.count,
    page,
    itemsPerPage,
  };
}
