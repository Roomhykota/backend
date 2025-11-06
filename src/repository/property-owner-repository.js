import { DocumentType } from "@prisma/client";
import { FileUpload } from "../middlewares/index.js";
import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";
import { hashPassword } from "./user-repository.js";

class PropertyOwnerRepository extends CrudRepository {
  constructor() {
    super(prisma.propertyOwner);
  }

  async createPropertyOwner(data) {
    const { profileImg, adharCard, panCard, password, ...userData } = data;

    try {
      const roleData = await prisma.role.findFirst({
        where: {
          name: "PROPERTY_OWNER",
        },
      });

      const hashedPassword = hashPassword(password);

      const result = await prisma.user.create({
        data: {
          ...userData,
          city: {
            connect: {
              id: userData.city,
            },
          },
          area: {
            connect: {
              id: userData.area,
            },
          },
          state: userData.state,

          country: userData.country,
          address: userData.address,
          zipCode: userData.zipCode,
          password: hashedPassword,
          image: {
            connect: {
              id: profileImg.id,
            },
          },
          role: {
            connect: {
              id: roleData.id,
            },
          },
          documents: {
            createMany: {
              data: [
                {
                  documentId: adharCard.id,
                  documentType: DocumentType.ADHAR_CARD,
                },
                {
                  documentId: panCard.id,
                  documentType: DocumentType.PAN_CARD,
                },
              ],
            },
          },
        },
        include: {
          documents: true,
        },
      });

      return result;
    } catch (error) {
      if (panCard) {
        await FileUpload.deleteFileFromCloudinary(panCard.publicId);

        await prisma.picture.delete({
          where: {
            id: panCard.id,
          },
        });
      }
      if (adharCard) {
        await FileUpload.deleteFileFromCloudinary(adharCard.publicId);

        await prisma.picture.delete({
          where: {
            id: adharCard.id,
          },
        });
      }

      if (profileImg) {
        await FileUpload.deleteFileFromCloudinary(profileImg.publicId);

        await prisma.picture.delete({
          where: {
            id: profileImg.id,
          },
        });
      }

      throw error;
    }
  }

  async updatePropertyOwner(id, data) {
    try {
      // idont want to update email and phone number
      const { profileImg, adharCard, panCard, email,  ...userData } = data;

      const roleData = await prisma.role.findFirst({
        where: {
          name: "PROPERTY_OWNER",
        },
      });

      const result = await prisma.user.update({
        where: {
          id,
        },
        data: {
          ...userData,
          role: {
            connect: {
              id: roleData.id,
            },
          },
          image: profileImg
            ? {
                connect: {
                  id: profileImg.id,
                },
              }
            : undefined,
          adharCard: adharCard
            ? {
                connect: {
                  id: adharCard.id,
                },
              }
            : undefined,
          panCard: panCard
            ? {
                connect: {
                  id: panCard.id,
                },
              }
            : undefined,
        },
        include: {
          adharCard: true,
          panCard: true,
        },
      });

      return result;
    } catch (error) {
      if (panCard && panCard.publicId) {
        await FileUpload.deleteFileFromCloudinary(panCard.publicId);

        await prisma.picture.delete({
          where: {
            id: panCard.id,
          },
        });
      }
      if (adharCard && adharCard.publicId) {
        await FileUpload.deleteFileFromCloudinary(adharCard.publicId);

        await prisma.picture.delete({
          where: {
            id: adharCard.id,
          },
        });
      }

      if (profileImg && profileImg.publicId) {
        await FileUpload.deleteFileFromCloudinary(profileImg.publicId);

        await prisma.picture.delete({
          where: {
            id: profileImg.id,
          },
        });
      }

      throw error;
    }
  }

  async getById(id) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: id },
        include: {
          adharCard: true,
          panCard: true,
          image: true,
        },
      });

      // delete user.password;

      return user;
    } catch (error) {
      throw error;
    }
  }

  async getAllOwners(filters, pagination, userId, roleId) {
    try {
      const role = await prisma.role.findUnique({ where: { id: roleId } });
      const roleName = role?.name;
      let propertyOwnerRole = await prisma.role.findFirst({ where: { name: "PROPERTY_OWNER" } });
      let propertyOwnerFilters = { ...filters, roleId: propertyOwnerRole.id };
      if (roleName === "CITY_MANAGER" && userId) {
        const cityManager = await prisma.user.findUnique({ where: { id: userId }, include: { location: true } });
        if (cityManager?.locationId) {
          propertyOwnerFilters.cityId = cityManager.locationId;
        }
      } else if (roleName === "AREA_MANAGER" && userId) {
        const areaManager = await prisma.user.findUnique({ where: { id: userId }, include: { location: true } });
        if (areaManager?.locationId) {
          propertyOwnerFilters.areaId = areaManager.locationId;
        }
      }
      const result = await prisma.user.findMany({
        where: propertyOwnerFilters,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { [pagination.sortBy]: pagination.sortOrder },
        include: { role: true, image: true, adharCard: true, panCard: true },
      });
      const total = await prisma.user.count({ where: propertyOwnerFilters });
      return {
        totalDocuments: total,
        currentPage: pagination.skip / pagination.limit + 1,
        totalPages: Math.ceil(total / pagination.limit),
        result,
      };
    } catch (error) {
      throw error;
    }
  }

  async delete(id) {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const isClientExist = await tx.user.findUnique({
          where: { id },
          include: {
            profileImg: true,
            documents: true,
          },
        });

        if (!isClientExist) {
          throw new Error("Client not found");
        }

        if (isClientExist.profileImgId) {
          await FileUpload.deleteFileFromCloudinary(isClientExist.profileImg.publicId);
          // deleting pan card coz user don't need it in future and keeping it will make DB redundant

          for (const doc of isClientExist.documents) {
            if (doc.documentType === DocumentType.PAN_CARD) {
              await tx.documents.delete({
                where: {
                  userId: isClientExist.id,
                },
              });

              await tx.picture.delete({
                where: {
                  id: doc.documentId,
                },
              });

              await FileUpload.deleteFileFromCloudinary(doc.documentId);
            } else if (doc.documentType === DocumentType.ADHAR_CARD) {
              await tx.documents.delete({
                where: {
                  ownerId_documentId: {
                    ownerId: isClientExist.id,
                    documentId: doc.documentId,
                  },
                },
              });

              await tx.picture.delete({
                where: {
                  id: doc.documentId,
                },
              });

              await FileUpload.deleteFileFromCloudinary(doc.documentId);
            }
          }
        }

        return await tx.propertyOwner.delete({
          where: { id },
        });
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getLastClient() {
    try {
      const result = await prisma.endUser.findFirst({
        orderBy: {
          createdAt: "desc",
        },
      });

      return result.firstName + " " + result.lastName + " - " + result.phone;
    } catch (error) {
      throw error;
    }
  }
}

export default PropertyOwnerRepository;
