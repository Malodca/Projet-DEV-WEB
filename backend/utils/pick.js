export default function pick(body, fields) {
  const data = {};
  fields.forEach((field) => {
    if (body && body[field] !== undefined) {
      data[field] = body[field];
    }
  });
  return data;
}
