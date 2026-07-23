import bcrypt from "bcryptjs";

export const hashPassword = (password) => bcrypt.hashSync(password, 10);

export const passwordMatches = (password, passwordHash) =>
  bcrypt.compareSync(password, passwordHash);
