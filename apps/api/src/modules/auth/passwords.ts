import argon2 from "argon2";

export const hashPassword = (password: string): Promise<string> => argon2.hash(password);

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

// When the username does not exist we still do the same slow work, so the response time
// does not reveal whether a username exists.
let dummyHash: Promise<string> | undefined;
export async function verifyAgainstDummy(password: string): Promise<void> {
  dummyHash ??= argon2.hash("not-a-real-password");
  await verifyPassword(await dummyHash, password);
}
