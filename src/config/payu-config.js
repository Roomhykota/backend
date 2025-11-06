import PayU from "payu-websdk";

const PAYU_MODE = process.env.PAYU_MODE;
const PAYU_MERCHANT_KEY = process.env.PAYU_MERCHANT_KEY;
const PAYU_MERCHANT_SALT = process.env.PAYU_MERCHANT_SALT;

const payuClient = new PayU(
  {
    key: PAYU_MERCHANT_KEY,
    salt: PAYU_MERCHANT_SALT,
  },
  PAYU_MODE
); // Possible value  = TEST/LIVE

export { payuClient, PAYU_MODE, PAYU_MERCHANT_KEY, PAYU_MERCHANT_SALT };
