import User from "../models/user.model.js";
import bcrypt from "bcryptjs";

export const createDefaultUserIfNone = async () => {
  try {
    const count = await User.count();
    if (count === 0) {
      const password = process.env.DEFAULT_ADMIN_PASSWORD || "Password123!";
      const hashed = bcrypt.hashSync(password, 10);
      const defaultEmail = process.env.DEFAULT_ADMIN_EMAIL || "admin@el-raed.com";
      const user = await User.create({
        username: "admin",
        email: defaultEmail,
        password: hashed,
        role: "admin",
      });
      console.log(`Default user created: ${defaultEmail}`);
    } else {
      console.log(`Users count: ${count}. Default user creation skipped.`);
    }
  } catch (err) {
    console.error("Error creating default user:", err);
  }
};

export default createDefaultUserIfNone;
