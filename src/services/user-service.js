import { ServerConfig } from '../config/index.js';
import { EmailVerificationRepository, UserRepository } from '../repository/index.js';
import prisma from '../utils/database/connect.js';
import { sendEmail } from '../utils/Email/email.js';
import { welcomeEmail } from '../templates/welcomeEmail.js';
import { Token } from '../utils/index.js';
import bcrypt from 'bcrypt';
class UserService {
  constructor() {
    this.userRepository = new UserRepository();
    // this.tanxRepository = new TransactionRepository();
    this.emailVerificationRepository = new EmailVerificationRepository();
  }

  hashPassword(password) {
    const salt = bcrypt.genSaltSync(+ServerConfig.SALT);
    const hashedPassword = bcrypt.hashSync(password, salt);
    return hashedPassword;
  }
  compare(plainPassword, hashedPassword) {
    return bcrypt.compareSync(plainPassword, hashedPassword);
  }

  async getUserByEmail(email) {
    try {
      const user = await this.userRepository.findBy({ email });
      return user;
    } catch (error) {
      throw error;
    }
  }

  async createTeam(data) {
    try {
      const user = await this.userRepository.createTeam(data);
      return user;
    } catch (error) {
      throw error;
    }
  }

  async getTeams(filterQueries, paginationQueries, excludedRoles) {
    try {
      const { searchText, ...filterData } = filterQueries;

      const filterConditions = [];

      // exclude "Tenant and property Owner from response"
      if (excludedRoles) {
        filterConditions.push({
          role: {
            is: {
              name: {
                notIn: excludedRoles,
              },
            },
          },
        });
      }

      if (searchText) {
        filterConditions.push({
          OR: ['firstName', 'lastName', 'email', 'role'].map((field) => {
            if (field === 'role') {
              return {
                role: {
                  name: {
                    contains: searchText,
                    mode: 'insensitive',
                  },
                },
              };
            } else
              return {
                [field]: {
                  contains: searchText,
                  mode: 'insensitive',
                },
              };
          }),
        });
      }

      if (Object.keys(filterData).length > 0) {
        filterConditions.push({
          AND: Object.keys(filterData).map((key) => {
            return {
              [key]: {
                equals: filterData[key],
              },
            };
          }),
        });
      }

      const filterOptions = filterConditions.length > 0 ? { AND: filterConditions } : {};

      const paginationOptions = {};

      paginationOptions['sortBy'] = paginationQueries.sortBy || 'createdAt';
      paginationOptions['sortOrder'] = paginationQueries.sortOrder || 'asc';
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions['limit'] = parseInt(paginationQueries.limit) || 10;
      paginationOptions['skip'] = (page - 1) * paginationOptions['limit'];

      const properties = await this.userRepository.getTeams(filterOptions, paginationOptions);
      return properties;
    } catch (error) {
      throw error;
    }
  }

  async signup(data, referralCode = null, res) {
    try {
      data.password = this.hashPassword(data.password);
      const user = await this.userRepository.create(data, {
        include: {
          role: {
            select: {
              name: true,
            },
          },
        },
      });
      console.log('user', user);

      // Send welcome email for tenants
      if (user.role && user.role.name === 'TENANT') {
        try {
          const emailHtml = welcomeEmail({
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
          });
          console.log('seding the email');
           sendEmail(user.email, 'Welcome to Roomhy! 🎉', emailHtml);
          console.log(`✅ Welcome email sent to ${user.email}`);
        } catch (emailError) {
          console.error(`❌ Failed to send welcome email to ${user.email}:`, emailError.message);
          // Don't throw error - email failure shouldn't break signup
        }
      } else {
        console.log('user is not a tenant');
      }

      // if (referralCode) {
      //   user.my_balance = 50;
      //   await user.save();
      //   await this.tanxRepository.create({
      //     user: user._id,
      //     amount: 50,
      //     status: "COMPLETED",
      //   });
      //   const referringUser = await this.userRepository.findBy({ referralCode: referralCode });
      //   if (referringUser) {
      //     referringUser.my_balance += 50;
      //     await referringUser.save();
      //     await this.tanxRepository.create({
      //       user: referringUser._id,
      //       amount: 50,
      //       status: "COMPLETED",
      //     });
      //   }
      // }

      const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = await Token.generateTokens(user);
      Token.setTokensCookies(res, accessToken, refreshToken, accessTokenExp, refreshTokenExp, 'web');

      return {
        accessToken,
        refreshToken,
        accessTokenExp,
        refreshTokenExp,
        user,
      };
    } catch (error) {
      throw error;
    }
  }

  // async businessSignup(data, res) {
  //   try {
  //     data.password = this.hashPassword(data.password);
  //     const user = await this.userRepository.create(data);

  //     const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = await Token.generateTokens(user);
  //     Token.setTokensCookies(res, accessToken, refreshToken, accessTokenExp, refreshTokenExp);

  //     return {
  //       accessToken,
  //       refreshToken,
  //       accessTokenExp,
  //       refreshTokenExp,
  //       user,
  //     };
  //   } catch (error) {
  //     throw error;
  //   }
  // }

  async verifyEmail(email, otp) {
    const existingUser = await this.userRepository.getUserByEmail(email);

    // Check if email doesn't exists
    if (!existingUser) {
      return res.status(404).json({ status: 'failed', message: "Email doesn't exists" });
    }

    // Check if email is already verified
    if (existingUser.is_verified) {
      return res.status(400).json({ status: 'failed', message: 'Email is already verified' });
    }

    // Check if there is a matching email verification OTP
    const emailVerification = await this.emailVerificationRepository.findBy({
      userId: existingUser._id,
      otp,
    });
    // const emailVerification = await EmailVerification.findOne({ userId: existingUser._id, otp });
    if (!emailVerification) {
      if (!existingUser.is_verified) {
        const otp = Math.floor(100000 + Math.random() * 900000);
        await this.emailVerificationRepository.create({
          userId: existingUser._id,
          otp,
        });

        await sendEmailVerificationOTP(req, existingUser);
        return res.status(400).json({
          status: 'failed',
          message: 'Invalid OTP, new OTP sent to your email',
        });
      }
      return res.status(400).json({ status: 'failed', message: 'Invalid OTP' });
    }

    // Check if OTP is expired
    const currentTime = new Date();
    // 15 * 60 * 1000 calculates the expiration period in milliseconds(15 minutes).
    const expirationTime = new Date(emailVerification.createdAt.getTime() + 15 * 60 * 1000);
    if (currentTime > expirationTime) {
      // OTP expired, send new OTP
      await sendEmailVerificationOTP(req, existingUser);
      return res.status(400).json({
        status: 'failed',
        message: 'OTP expired, new OTP sent to your email',
      });
    }

    // OTP is valid and not expired, mark email as verified
    existingUser.is_verified = true;
    await existingUser.save();

    // Delete email verification document
    await emailVerification.deleteMany({ userId: existingUser._id });
  }

  async signin(data, res) {
    try {
      const user = await prisma.user.findUnique({
        where: {
          email: data.email,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          dateOfBirth: true,
          status: true,
          password: true,
          image: {
            select: {
              secureUrl: true,
            },
          },
          roleId: true,
          role: {
            select: {
              name: true,
              permissions: true,
            },
          },
          location: true,
        },
      });

      if (!user) {
        throw {
          message: "Email doesn't exist",
        };
      }

      if (!this.compare(data.password, user.password)) {
        throw {
          message: 'incorrect password',
        };
      }

      if (user.role.name === 'TENANT') {
        throw {
          message: 'You are not authorized to access this route',
        };
      }

      const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = await Token.generateTokens(user);

      Token.setTokensCookies(res, accessToken, refreshToken, accessTokenExp, refreshTokenExp, 'admin');

      delete user.password;

      return {
        accessToken,
        refreshToken,
        accessTokenExp,
        refreshTokenExp,
        user,
      };
    } catch (error) {
      throw error;
    }
  }

  async tenantSignin(data, res) {
    try {
      const user = await prisma.user.findUnique({
        where: {
          email: data.email,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          dateOfBirth: true,
          status: true,
          password: true,
          image: {
            select: {
              secureUrl: true,
            },
          },
          role: {
            select: {
              name: true,
              permissions: true,
            },
          },
        },
      });

      if (!user) {
        throw {
          message: "Email doesn't exist",
        };
      }

      if (!this.compare(data.password, user.password)) {
        throw {
          message: 'incorrect password',
        };
      }

      if (user.role.name !== 'TENANT') {
        throw {
          message: 'You are not authorized to access this route',
        };
      }

      const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = await Token.generateTokens(user);

      Token.setTokensCookies(res, accessToken, refreshToken, accessTokenExp, refreshTokenExp, 'web');

      delete user.password;

      return {
        accessToken,
        refreshToken,
        accessTokenExp,
        refreshTokenExp,
        user,
      };
    } catch (error) {
      throw error;
    }
  }

  async changeUserPassword(id, password) {
    try {
      const newHashPassword = this.hashPassword(password);
      await this.userRepository.update(id, { password: newHashPassword });
    } catch (error) {
      throw error;
    }
  }
  async sendUserPasswordResetEmail(email) {
    try {
      const user = await this.getUserByEmail(email);

      if (!user) {
        return res.status(404).json({ status: 'failed', message: "Email doesn't exist" });
      }
      // Generate token for password reset
      const token = await Token.generateTokenForResetPassword(user);
      // Reset Link
      const resetLink = `${ServerConfig.FRONTEND_HOST_WEB}/account/reset-password-confirm/${user._id}/${token}`;

      // Send password reset email
      sendEmail(user.email, 'Password Reset', `<p>Hello ${user.name},</p><p>Please <a href="${resetLink}">click here</a> to reset your password.</p>`);
    } catch (error) {
      throw error;
    }
  }

  async userPasswordReset(id, token, password) {
    try {
      // Find user by ID
      const user = this.userRepository.get(id);
      if (!user) {
        return res.status(404).json({ status: 'failed', message: 'User not found' });
      }

      Token.verifyResetToken(token);

      const hashedPassword = this.hashPassword(password);

      await this.userRepository.update(id, { password: hashedPassword });
    } catch (error) {
      throw error;
    }
  }

  async userProfile(user) {
    try {
      const result = await this.userRepository.getProfile(user);
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export default UserService;
