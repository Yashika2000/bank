// Creates three demo customers (aiko, kenji, mika) and a few transfers between them.
// Run it with:  pnpm seed        Safe to run again: it skips what already exists.
import { config } from "./config.js";
import { createDb, type Db } from "./db/connection.js";
import { createUserWithAccount, findUserByUsername } from "./modules/auth/service.js";
import { hashPassword } from "./modules/auth/passwords.js";
import { getAccountByUserId } from "./modules/transfers/ledger.js";
import { createTransfer } from "./modules/transfers/service.js";

if (config.isProd) throw new Error("The seed script is for practice data only.");

const PASSWORD = "demo-password-123";
const db = createDb(config.dbPath);

async function ensureCustomer(db: Db, username: string, fullName: string) {
  let user = findUserByUsername(db, username);
  if (!user) {
    user = createUserWithAccount(db, { username, fullName, passwordHash: await hashPassword(PASSWORD) }).user;
  }
  const account = getAccountByUserId(db, user.id);
  if (!account) throw new Error(`No account for ${username}`);
  return { user, account };
}

const aiko = await ensureCustomer(db, "aiko", "AIKO TANAKA");
const kenji = await ensureCustomer(db, "kenji", "KENJI SATO");
const mika = await ensureCustomer(db, "mika", "MIKA ITO");

const dest = (c: typeof aiko) => ({ toBranch: c.account.branch_code, toAccountNumber: c.account.account_number });
// Fixed keys, so running the seed twice does not repeat the transfers.
createTransfer(db, mika.user.id, "seed-mika-to-aiko-1", { ...dest(aiko), amountYen: 1300 });
createTransfer(db, aiko.user.id, "seed-aiko-to-kenji-1", { ...dest(kenji), amountYen: 800 });
createTransfer(db, aiko.user.id, "seed-aiko-to-mika-1", { ...dest(mika), amountYen: 1500 });
createTransfer(db, kenji.user.id, "seed-kenji-to-aiko-1", { ...dest(aiko), amountYen: 3000 });

console.log("\nDemo customers (password for all: " + PASSWORD + ")\n");
for (const c of [aiko, kenji, mika]) {
  const a = getAccountByUserId(db, c.user.id)!;
  console.log(`  ${c.user.username.padEnd(6)} ${c.user.full_name.padEnd(12)} branch ${a.branch_code}  account ${a.account_number}  balance ${a.balance_yen}`);
}
console.log("");
