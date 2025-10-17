function isStrongPassword(password) {
  if (typeof password !== 'string') return false;
  // Min 8, at least 1 uppercase, 1 lowercase, 1 number, 1 special
  const re = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  return re.test(password);
}

module.exports = { isStrongPassword };




