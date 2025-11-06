import { FileUpload } from '../middlewares/index.js';
import PropertyService from '../services/property-service.js';
import { SuccessResponse, ErrorResponse } from '../utils/common/index.js';
import { StatusCodes } from 'http-status-codes';
import prisma from '../utils/database/connect.js';
import { PictureCategory, Prisma, PropertyStatus } from '@prisma/client';
import { hashPassword } from '../repository/user-repository.js';
import fs from 'fs/promises';
import slugify from 'slugify';
import { sendEmail } from '../utils/Email/email.js';
import { ownerWelcomeEmail } from '../templates/ownerWelcomeEmail.js';
import { ServerConfig } from '../config/index.js';

const propertyService = new PropertyService();

const multiUploader = FileUpload.upload.any();
const generateRoomhyId = async () => {
  const lastProperty = await propertyService.getLatestProperty();

  // Get the latest number from the last property
  let lastNumber = 0;
  if (lastProperty && lastProperty.slug) {
    const match = lastProperty.slug.match(/roomhy(\d+)/);
    if (match) {
      lastNumber = parseInt(match[1], 10);
    }
  }

  const newNumber = lastNumber + 1;

  // Format the new ID with the "roomhy" prefix
  return `roomhy${String(newNumber).padStart(4, '0')}`;
};

export const createPicture = async (pictureData) => {
  return prisma.picture.create({
    data: pictureData,
  });
};

export const cleanupUploadedFiles = async (files) => {
  if (!files || !Array.isArray(files)) return;

  for (const file of files) {
    try {
      // Delete from local uploads folder if exists
      if (file.path) {
        await fs.access(file.path); // Check if file exists before trying to delete
        await fs.unlink(file.path);
      }
    } catch (error) {
      // Ignore ENOENT errors (file not found) as they're expected
      if (error.code !== 'ENOENT') {
        console.error('Error deleting local file:', error);
      }
    }
  }
};

export const cleanupCloudinaryImages = async (pictures) => {
  if (!pictures || !Array.isArray(pictures)) return;

  for (const picture of pictures) {
    try {
      if (picture.publicId) {
        await FileUpload.deleteFileFromCloudinary(picture.publicId);
      }
      if (picture.id) {
        await prisma.picture.delete({
          where: { id: picture.id },
        });
      }
    } catch (error) {
      console.error('Error deleting cloudinary image:', error);
    }
  }
};


/*
export async function createProperty(req, res) {
  // Store uploaded images for cleanup in case of failure
  const uploadedPictures = [];

  try {
    await new Promise((resolve, reject) => {
      multiUploader(req, res, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const requestData = JSON.parse(req.body.data);
    const { ownerDetails, propertyDetails } = requestData;
    const name = propertyDetails.name;
    const slug = slugify(name, { lower: true, strict: true });
    // Process property data
    propertyDetails.slug = slug;

    const isPropertyExist = await prisma.property.findFirst({
      where: { slug: propertyDetails.slug },
    });

    if (isPropertyExist) {
      throw new Error('Property already exists with this name.');
    }

    propertyDetails.roomhyId = await generateRoomhyId();

    const filesGroupedByFieldname = req.files.reduce((acc, file) => {
      if (!acc[file.fieldname]) {
        acc[file.fieldname] = [];
      }
      acc[file.fieldname].push(file);
      return acc;
    }, {});

    // Handle Property Images and Thumbnail
    let propertyImageIds = [];
    if (filesGroupedByFieldname.images) {
      const uploadedImages = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.images, `properties/${propertyDetails.slug}/images`);

      // Store all uploaded image IDs
      for (const image of uploadedImages) {
        const picture = await createPicture({
          assetId: image.asset_id,
          publicId: image.public_id,
          secureUrl: image.secure_url,
          format: image.format,
          width: image.width,
          height: image.height,
          resourceType: image.resource_type,
        });
        uploadedPictures.push(picture);
        propertyImageIds?.push({ id: picture.id });
      }

      if (propertyDetails.thumbnailIndex !== undefined && propertyDetails.thumbnailIndex < uploadedImages.length) {
        propertyDetails.thumbnailId = propertyImageIds[propertyDetails.thumbnailIndex].id;
      }
    }

    propertyDetails.images = [...propertyImageIds];

    // Check if we have a thumbnail (either from separate upload or from images)
    if (!propertyDetails.thumbnailId) {
      // Still check for separate thumbnail file
      if (filesGroupedByFieldname.thumbnail) {
        const [uploadedThumbnail] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.thumbnail, `properties/${propertyDetails.slug}/thumbnail`);
        const thumbnailPicture = await createPicture({
          assetId: uploadedThumbnail.asset_id,
          publicId: uploadedThumbnail.public_id,
          secureUrl: uploadedThumbnail.secure_url,
          format: uploadedThumbnail.format,
          width: uploadedThumbnail.width,
          height: uploadedThumbnail.height,
          resourceType: uploadedThumbnail.resource_type,
        });
        propertyDetails.thumbnailId = thumbnailPicture.id;
        uploadedPictures.push(thumbnailPicture);
      } else {
        throw new Error('Thumbnail not found');
      }
    }

    // Process owner documents with tracking
    if (filesGroupedByFieldname.panCard) {
      const [uploadedPanCard] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.panCard, `owners/${ownerDetails.email}/documents`);
      const panCardPicture = await createPicture({
        assetId: uploadedPanCard.asset_id,
        publicId: uploadedPanCard.public_id,
        secureUrl: uploadedPanCard.secure_url,
        format: uploadedPanCard.format,
        width: uploadedPanCard.width,
        height: uploadedPanCard.height,
        resourceType: uploadedPanCard.resource_type,
      });
      uploadedPictures.push(panCardPicture);
      ownerDetails.panCard = panCardPicture;
    }

    if (filesGroupedByFieldname.adhar) {
      const [uploadedAdhar] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.adhar, `owners/${ownerDetails.email}/documents`);
      ownerDetails.adharCard = await createPicture({
        assetId: uploadedAdhar.asset_id,
        publicId: uploadedAdhar.public_id,
        secureUrl: uploadedAdhar.secure_url,
        format: uploadedAdhar.format,
        width: uploadedAdhar.width,
        height: uploadedAdhar.height,
        resourceType: uploadedAdhar.resource_type,
      });
      uploadedPictures.push(ownerDetails.adharCard);
    }

    if (filesGroupedByFieldname.profileImg) {
      const [uploadedProfileImg] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.profileImg, `owners/${ownerDetails.email}/profile`);
      ownerDetails.profileImg = await createPicture({
        assetId: uploadedProfileImg.asset_id,
        publicId: uploadedProfileImg.public_id,
        secureUrl: uploadedProfileImg.secure_url,
        format: uploadedProfileImg.format,
        width: uploadedProfileImg.width,
        height: uploadedProfileImg.height,
        resourceType: uploadedProfileImg.resource_type,
      });
      uploadedPictures.push(ownerDetails.profileImg);
    }

    // Process room type images
    const roomTypeImages = [];

    // Process Single Bed Images
    if (filesGroupedByFieldname.singleBedImages) {
      const uploadedSingleBedImages = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.singleBedImages, `properties/${propertyDetails.slug}/single-bed`);

      for (let i = 0; i < uploadedSingleBedImages.length; i++) {
        const image = uploadedSingleBedImages[i];
        const picture = await createPicture({
          assetId: image.asset_id,
          publicId: image.public_id,
          secureUrl: image.secure_url,
          format: image.format,
          width: image.width,
          height: image.height,
          resourceType: image.resource_type,
        });
        uploadedPictures.push(picture);

        roomTypeImages.push({
          roomType: 'SINGLE_BED',
          pictureId: picture.id,
          isThumbnail: i === (propertyDetails.singleBedImages?.thumbnailIndex || 0),
        });
      }
    }

    // Process Double Bed Images
    if (filesGroupedByFieldname.doubleBedImages) {
      const uploadedDoubleBedImages = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.doubleBedImages, `properties/${propertyDetails.slug}/double-bed`);

      for (let i = 0; i < uploadedDoubleBedImages.length; i++) {
        const image = uploadedDoubleBedImages[i];
        const picture = await createPicture({
          assetId: image.asset_id,
          publicId: image.public_id,
          secureUrl: image.secure_url,
          format: image.format,
          width: image.width,
          height: image.height,
          resourceType: image.resource_type,
        });
        uploadedPictures.push(picture);

        roomTypeImages.push({
          roomType: 'DOUBLE_BED',
          pictureId: picture.id,
          isThumbnail: i === (propertyDetails.doubleBedImages?.thumbnailIndex || 0),
        });
      }
    }

    // Process Balcony Images
    if (filesGroupedByFieldname.balconyImages) {
      const uploadedBalconyImages = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.balconyImages, `properties/${propertyDetails.slug}/balcony`);

      for (let i = 0; i < uploadedBalconyImages.length; i++) {
        const image = uploadedBalconyImages[i];
        const picture = await createPicture({
          assetId: image.asset_id,
          publicId: image.public_id,
          secureUrl: image.secure_url,
          format: image.format,
          width: image.width,
          height: image.height,
          resourceType: image.resource_type,
        });
        uploadedPictures.push(picture);

        roomTypeImages.push({
          roomType: 'BALCONY',
          pictureId: picture.id,
          isThumbnail: i === (propertyDetails.balconyImages?.thumbnailIndex || 0),
        });
      }
    }

    // Perform everything in a transaction
    const result = await prisma.$transaction(
      async (tx) => {
        // 1. Find the property owner role
        const roleData = await tx.role.findFirst({
          where: {
            name: 'PROPERTY_OWNER',
          },
        });

        // 2. Hash the password
        const hashedPassword = hashPassword(ownerDetails.password);

        // 3. Create the property owner (user)
        const propertyOwner = await tx.user.create({
          data: {
            firstName: ownerDetails.firstName,
            lastName: ownerDetails.lastName,
            email: ownerDetails.email,
            phone: ownerDetails.phone,
            address: ownerDetails.address,
            city: {
              connect: {
                id: ownerDetails.city,
              },
            },
            area: {
              connect: {
                id: ownerDetails.area,
              },
            },
            state: ownerDetails.state,
            country: ownerDetails.country,
            zipCode: ownerDetails.zipCode,
            password: hashedPassword,
            image: {
              connect: {
                id: ownerDetails.profileImg.id,
              },
            },
            role: {
              connect: {
                id: roleData.id,
              },
            },
            adharCard: {
              connect: {
                id: ownerDetails.adharCard.id,
              },
            },
            panCard: {
              connect: {
                id: ownerDetails.panCard.id,
              },
            },
            // Bank details
            ifsc: ownerDetails.ifsc,
            accountNo: ownerDetails.accountNo,
            bankName: ownerDetails.bankName,
            branchName: ownerDetails.branchName,
            region: ownerDetails.region, // Add region field
          },
          include: {
            image: true,
            city: true,
            area: true,
            role: true,
            adharCard: true,
            panCard: true,
          },
        });

        // 4. Create the property
        const {
          thumbnailIndex,
          city,
          latitude,
          longitude,
          area,
          singleBedImages,
          doubleBedImages,
          balconyImages,
          nearbyPlaces,
          state, // Exclude state since we map it to region
          ...restPropertyData
        } = propertyDetails;

        const property = await tx.property.create({
          data: {
            ...restPropertyData,
            region: propertyDetails.state || 'Default Region', // Map region to state field from payload
            country: 'india', // Lowercase india
            ownerId: propertyOwner.id,
            cityId: city,
            areaId: area,
            latitude: latitude?.toString(),
            longitude: longitude?.toString(),
            pricePerWithoutDiscount: parseFloat(propertyDetails.pricePerWithoutDiscount),
            pricePerWithDiscount: parseFloat(propertyDetails.pricePerWithDiscount),
            singleBedRentWithDiscount: parseFloat(propertyDetails.singleBedRentWithDiscount),
            singleBedRentWithoutDiscount: parseFloat(propertyDetails.singleBedRentWithoutDiscount),
            doubleBedRentWithDiscount: parseFloat(propertyDetails.doubleBedRentWithDiscount),
            doubleBedRentWithoutDiscount: parseFloat(propertyDetails.doubleBedRentWithoutDiscount),
            balconyRentWithDiscount: parseFloat(propertyDetails.balconyRentWithDiscount),
            balconyRentWithoutDiscount: parseFloat(propertyDetails.balconyRentWithoutDiscount),
            amenities: {
              connect: propertyDetails.amenities && propertyDetails.amenities.length > 0 ? propertyDetails.amenities.map((id) => ({ id })) : [],
            },
            images: {
              connect: propertyDetails.images,
            },
            thumbnailId: propertyDetails.thumbnailId,
            // Create nearby places
            nearbyPlaces: {
              create:
                nearbyPlaces?.map((place) => ({
                  name: place.name,
                  distance: parseFloat(place.distance),
                  unit: place.unit,
                })) || [],
            },
            // Create room type images
            roomTypeImages: {
              create: roomTypeImages.map((img) => ({
                roomType: img.roomType,
                pictureId: img.pictureId,
                isThumbnail: img.isThumbnail,
              })),
            },
          },
          include: {
            amenities: true,
            thumbnail: true,
            images: true,
            nearbyPlaces: true,
            roomTypeImages: {
              include: {
                picture: true,
              },
            },
          },
        });

        return { property, owner: propertyOwner };
      },
      {
        // Set a longer timeout for the transaction if needed
        timeout: 30000,
      },
    );

    // Clean up local uploaded files after successful transaction
    await cleanupUploadedFiles(req.files);

    // Send welcome email to the property owner (non-blocking)
    try {
      const webUrl = ServerConfig.FRONTEND_HOST_WEB || process.env.FRONTEND_HOST_WEB || 'https://roomhy.com';
      const adminUrl = ServerConfig.FRONTEND_HOST_DASHBOARD || process.env.FRONTEND_HOST_DASHBOARD || 'https://admin.roomhy.com';
      const loginUrl = `${webUrl}/login`;
      const dashboardUrl = `${adminUrl}/dashboard`;
      const emailHtml = ownerWelcomeEmail({
        firstName: result.owner.firstName,
        lastName: result.owner.lastName,
        email: result.owner.email,
        password: ownerDetails.password,
        propertyName: result.property.name,
        propertySlug: result.property.slug,
        loginUrl,
        dashboardUrl,
      });
      // Fire-and-forget; do not block response
      sendEmail(result.owner.email, 'Welcome to Roomhy — Your Property Is Live', emailHtml).catch((e) => {
        console.error('Owner welcome email failed:', e);
      });
    } catch (mailErr) {
      console.error('Error preparing owner welcome email:', mailErr);
    }

    SuccessResponse.data = result;
    SuccessResponse.message = 'Property and owner created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    console.log('error---', error);
    // Cleanup all uploaded images from both Cloudinary and database
    await cleanupCloudinaryImages(uploadedPictures);

    // Cleanup local uploaded files
    await cleanupUploadedFiles(req.files);

    // Handle Prisma unique constraint violation error
    if (error.name === 'PrismaClientKnownRequestError' && error.code === 'P2002') {
      if (error.meta?.target?.includes('email')) {
        ErrorResponse.message = 'A user with this email already exists.';
        ErrorResponse.error = {
          field: 'email',
          message: 'This email is already registered in our system. Please use a different email address.',
        };
        return res.status(StatusCodes.CONFLICT).json(ErrorResponse);
      }

      // Handle other unique constraint violations if needed
      ErrorResponse.message = 'Duplicate entry detected.';
      ErrorResponse.error = {
        field: error.meta?.target?.[0] || 'unknown',
        message: `The ${error.meta?.target?.[0] || 'field'} you provided already exists.`,
      };
      return res.status(StatusCodes.CONFLICT).json(ErrorResponse);
    }

    // Handle other errors
    ErrorResponse.error = error;
    ErrorResponse.success = false;
    ErrorResponse.message = error.message || 'An unexpected error occurred';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

*/



export async function createProperty(req, res) {
  // Store uploaded images for cleanup in case of failure
  const uploadedPictures = [];

  try {
    await new Promise((resolve, reject) => {
      multiUploader(req, res, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const requestData = JSON.parse(req.body.data);
    const { ownerDetails, propertyDetails } = requestData;
    
      let propertyOwner;
      if (ownerDetails) {
        propertyOwner = null; // Will be created inside the transaction
      } else {
        propertyOwner = req.user;
        if (!propertyOwner) {
          throw new Error('Authentication required to create property');
        }
      }
    
    
    const name = propertyDetails.name;
    const slug = slugify(name, { lower: true, strict: true });
    // Process property data
    propertyDetails.slug = slug;

    const isPropertyExist = await prisma.property.findFirst({
      where: { slug: propertyDetails.slug },
    });

    if (isPropertyExist) {
      throw new Error('Property already exists with this name.');
    }

    propertyDetails.roomhyId = await generateRoomhyId();

    const filesGroupedByFieldname = req.files.reduce((acc, file) => {
      if (!acc[file.fieldname]) {
        acc[file.fieldname] = [];
      }
      acc[file.fieldname].push(file);
      return acc;
    }, {});

    // Handle Property Images and Thumbnail
    let propertyImageIds = [];
    if (filesGroupedByFieldname.images) {
      const uploadedImages = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.images, `properties/${propertyDetails.slug}/images`);

      // Store all uploaded image IDs
      for (const image of uploadedImages) {
        const picture = await createPicture({
          assetId: image.asset_id,
          publicId: image.public_id,
          secureUrl: image.secure_url,
          format: image.format,
          width: image.width,
          height: image.height,
          resourceType: image.resource_type,
        });
        uploadedPictures.push(picture);
        propertyImageIds?.push({ id: picture.id });
      }

      if (propertyDetails.thumbnailIndex !== undefined && propertyDetails.thumbnailIndex < uploadedImages.length) {
        propertyDetails.thumbnailId = propertyImageIds[propertyDetails.thumbnailIndex].id;
      }
    }

    propertyDetails.images = [...propertyImageIds];

    // Check if we have a thumbnail (either from separate upload or from images)
    if (!propertyDetails.thumbnailId) {
      // Still check for separate thumbnail file
      if (filesGroupedByFieldname.thumbnail) {
        const [uploadedThumbnail] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.thumbnail, `properties/${propertyDetails.slug}/thumbnail`);
        const thumbnailPicture = await createPicture({
          assetId: uploadedThumbnail.asset_id,
          publicId: uploadedThumbnail.public_id,
          secureUrl: uploadedThumbnail.secure_url,
          format: uploadedThumbnail.format,
          width: uploadedThumbnail.width,
          height: uploadedThumbnail.height,
          resourceType: uploadedThumbnail.resource_type,
        });
        propertyDetails.thumbnailId = thumbnailPicture.id;
        uploadedPictures.push(thumbnailPicture);
      } else {
        throw new Error('Thumbnail not found');
      }
    }

    // Process owner documents with tracking
    if (filesGroupedByFieldname.panCard) {
      const [uploadedPanCard] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.panCard, `owners/${ownerDetails.email}/documents`);
      const panCardPicture = await createPicture({
        assetId: uploadedPanCard.asset_id,
        publicId: uploadedPanCard.public_id,
        secureUrl: uploadedPanCard.secure_url,
        format: uploadedPanCard.format,
        width: uploadedPanCard.width,
        height: uploadedPanCard.height,
        resourceType: uploadedPanCard.resource_type,
      });
      uploadedPictures.push(panCardPicture);
      ownerDetails.panCard = panCardPicture;
    }

    if (filesGroupedByFieldname.adhar) {
      const [uploadedAdhar] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.adhar, `owners/${ownerDetails.email}/documents`);
      ownerDetails.adharCard = await createPicture({
        assetId: uploadedAdhar.asset_id,
        publicId: uploadedAdhar.public_id,
        secureUrl: uploadedAdhar.secure_url,
        format: uploadedAdhar.format,
        width: uploadedAdhar.width,
        height: uploadedAdhar.height,
        resourceType: uploadedAdhar.resource_type,
      });
      uploadedPictures.push(ownerDetails.adharCard);
    }

    if (filesGroupedByFieldname.profileImg) {
      const [uploadedProfileImg] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.profileImg, `owners/${ownerDetails.email}/profile`);
      ownerDetails.profileImg = await createPicture({
        assetId: uploadedProfileImg.asset_id,
        publicId: uploadedProfileImg.public_id,
        secureUrl: uploadedProfileImg.secure_url,
        format: uploadedProfileImg.format,
        width: uploadedProfileImg.width,
        height: uploadedProfileImg.height,
        resourceType: uploadedProfileImg.resource_type,
      });
      uploadedPictures.push(ownerDetails.profileImg);
    }

    // Process room type images
    const roomTypeImages = [];

    // Process Single Bed Images
    if (filesGroupedByFieldname.singleBedImages) {
      const uploadedSingleBedImages = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.singleBedImages, `properties/${propertyDetails.slug}/single-bed`);

      for (let i = 0; i < uploadedSingleBedImages.length; i++) {
        const image = uploadedSingleBedImages[i];
        const picture = await createPicture({
          assetId: image.asset_id,
          publicId: image.public_id,
          secureUrl: image.secure_url,
          format: image.format,
          width: image.width,
          height: image.height,
          resourceType: image.resource_type,
        });
        uploadedPictures.push(picture);

        roomTypeImages.push({
          roomType: 'SINGLE_BED',
          pictureId: picture.id,
          isThumbnail: i === (propertyDetails.singleBedImages?.thumbnailIndex || 0),
        });
      }
    }

    // Process Double Bed Images
    if (filesGroupedByFieldname.doubleBedImages) {
      const uploadedDoubleBedImages = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.doubleBedImages, `properties/${propertyDetails.slug}/double-bed`);

      for (let i = 0; i < uploadedDoubleBedImages.length; i++) {
        const image = uploadedDoubleBedImages[i];
        const picture = await createPicture({
          assetId: image.asset_id,
          publicId: image.public_id,
          secureUrl: image.secure_url,
          format: image.format,
          width: image.width,
          height: image.height,
          resourceType: image.resource_type,
        });
        uploadedPictures.push(picture);

        roomTypeImages.push({
          roomType: 'DOUBLE_BED',
          pictureId: picture.id,
          isThumbnail: i === (propertyDetails.doubleBedImages?.thumbnailIndex || 0),
        });
      }
    }

    // Process Balcony Images
    if (filesGroupedByFieldname.balconyImages) {
      const uploadedBalconyImages = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.balconyImages, `properties/${propertyDetails.slug}/balcony`);

      for (let i = 0; i < uploadedBalconyImages.length; i++) {
        const image = uploadedBalconyImages[i];
        const picture = await createPicture({
          assetId: image.asset_id,
          publicId: image.public_id,
          secureUrl: image.secure_url,
          format: image.format,
          width: image.width,
          height: image.height,
          resourceType: image.resource_type,
        });
        uploadedPictures.push(picture);

        roomTypeImages.push({
          roomType: 'BALCONY',
          pictureId: picture.id,
          isThumbnail: i === (propertyDetails.balconyImages?.thumbnailIndex || 0),
        });
      }
    }

    // Perform everything in a transaction
    const result = await prisma.$transaction(
      async (tx) => {
        // 1. Find the property owner role
            if(ownerDetails){
          const roleData = await tx.role.findFirst({
          where: {
            name: 'PROPERTY_OWNER',
          },
        });

        // 2. Hash the password
        const hashedPassword = hashPassword(ownerDetails.password);

        // 3. Create the property owner (user)
         propertyOwner = await tx.user.create({
          data: {
            firstName: ownerDetails.firstName,
            lastName: ownerDetails.lastName,
            email: ownerDetails.email,
            phone: ownerDetails.phone,
            address: ownerDetails.address,
            city: {
              connect: {
                id: ownerDetails.city,
              },
            },
            area: {
              connect: {
                id: ownerDetails.area,
              },
            },
            state: ownerDetails.state,
            country: ownerDetails.country,
            zipCode: ownerDetails.zipCode,
            password: hashedPassword,
            image: {
              connect: {
                id: ownerDetails.profileImg.id,
              },
            },
            role: {
              connect: {
                id: roleData.id,
              },
            },
            adharCard: {
              connect: {
                id: ownerDetails.adharCard.id,
              },
            },
            panCard: {
              connect: {
                id: ownerDetails.panCard.id,
              },
            },
            // Bank details
            ifsc: ownerDetails.ifsc,
            accountNo: ownerDetails.accountNo,
            bankName: ownerDetails.bankName,
            branchName: ownerDetails.branchName,
            region: ownerDetails.region, // Add region field
          },
          include: {
            image: true,
            city: true,
            area: true,
            role: true,
            adharCard: true,
            panCard: true,
          },
        });
      }else {
  // Use existing owner from req.user
  propertyOwner = await tx.user.findUnique({
    where: {
      id: req.user.id,
    },
    include: {
      image: true,
      city: true,
      area: true,
      role: true,
      adharCard: true,
      panCard: true,
    },
  });

  if (!propertyOwner) {
    throw new Error('Authenticated user not found.');
  }
}

        // 4. Create the property
        const {
          thumbnailIndex,
          city,
          latitude,
          longitude,
          area,
          singleBedImages,
          doubleBedImages,
          balconyImages,
          nearbyPlaces,
          state, // Exclude state since we map it to region
          ...restPropertyData
        } = propertyDetails;

        const property = await tx.property.create({
          data: {
            ...restPropertyData,
            region: propertyDetails.state || 'Default Region', // Map region to state field from payload
            country: 'india', // Lowercase india
            ownerId: propertyOwner.id,
            cityId: city,
            areaId: area,
            latitude: latitude?.toString(),
            longitude: longitude?.toString(),
            pricePerWithoutDiscount: parseFloat(propertyDetails.pricePerWithoutDiscount),
            pricePerWithDiscount: parseFloat(propertyDetails.pricePerWithDiscount),
            singleBedRentWithDiscount: parseFloat(propertyDetails.singleBedRentWithDiscount),
            singleBedRentWithoutDiscount: parseFloat(propertyDetails.singleBedRentWithoutDiscount),
            doubleBedRentWithDiscount: parseFloat(propertyDetails.doubleBedRentWithDiscount),
            doubleBedRentWithoutDiscount: parseFloat(propertyDetails.doubleBedRentWithoutDiscount),
            balconyRentWithDiscount: parseFloat(propertyDetails.balconyRentWithDiscount),
            balconyRentWithoutDiscount: parseFloat(propertyDetails.balconyRentWithoutDiscount),
            amenities: {
              connect: propertyDetails.amenities && propertyDetails.amenities.length > 0 ? propertyDetails.amenities.map((id) => ({ id })) : [],
            },
            images: {
              connect: propertyDetails.images,
            },
            thumbnailId: propertyDetails.thumbnailId,
            // Create nearby places
            nearbyPlaces: {
              create:
                nearbyPlaces?.map((place) => ({
                  name: place.name,
                  distance: parseFloat(place.distance),
                  unit: place.unit,
                })) || [],
            },
            // Create room type images
            roomTypeImages: {
              create: roomTypeImages.map((img) => ({
                roomType: img.roomType,
                pictureId: img.pictureId,
                isThumbnail: img.isThumbnail,
              })),
            },
          },
          include: {
            amenities: true,
            thumbnail: true,
            images: true,
            nearbyPlaces: true,
            roomTypeImages: {
              include: {
                picture: true,
              },
            },
          },
        });

        return { property, owner: propertyOwner };
      },
      {
        // Set a longer timeout for the transaction if needed
        timeout: 30000,
      },
    );

    // Clean up local uploaded files after successful transaction
    await cleanupUploadedFiles(req.files);

    // Send welcome email to the property owner (non-blocking)
    try {
      const webUrl = ServerConfig.FRONTEND_HOST_WEB || process.env.FRONTEND_HOST_WEB || 'https://roomhy.com';
      const adminUrl = ServerConfig.FRONTEND_HOST_DASHBOARD || process.env.FRONTEND_HOST_DASHBOARD || 'https://admin.roomhy.com';
      const loginUrl = `${webUrl}/login`;
      const dashboardUrl = `${adminUrl}/dashboard`;
      const emailHtml = ownerWelcomeEmail({
        firstName: result.owner.firstName,
        lastName: result.owner.lastName,
        email: result.owner.email,
        password: ownerDetails.password,
        propertyName: result.property.name,
        propertySlug: result.property.slug,
        loginUrl,
        dashboardUrl,
      });
      // Fire-and-forget; do not block response
      sendEmail(result.owner.email, 'Welcome to Roomhy — Your Property Is Live', emailHtml).catch((e) => {
        console.error('Owner welcome email failed:', e);
      });
    } catch (mailErr) {
      console.error('Error preparing owner welcome email:', mailErr);
    }

    SuccessResponse.data = result;
    SuccessResponse.message = 'Property and owner created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    console.log('error---', error);
    // Cleanup all uploaded images from both Cloudinary and database
    await cleanupCloudinaryImages(uploadedPictures);

    // Cleanup local uploaded files
    await cleanupUploadedFiles(req.files);

    // Handle Prisma unique constraint violation error
    if (error.name === 'PrismaClientKnownRequestError' && error.code === 'P2002') {
      if (error.meta?.target?.includes('email')) {
        ErrorResponse.message = 'A user with this email already exists.';
        ErrorResponse.error = {
          field: 'email',
          message: 'This email is already registered in our system. Please use a different email address.',
        };
        return res.status(StatusCodes.CONFLICT).json(ErrorResponse);
      }

      // Handle other unique constraint violations if needed
      ErrorResponse.message = 'Duplicate entry detected.';
      ErrorResponse.error = {
        field: error.meta?.target?.[0] || 'unknown',
        message: `The ${error.meta?.target?.[0] || 'field'} you provided already exists.`,
      };
      return res.status(StatusCodes.CONFLICT).json(ErrorResponse);
    }

    // Handle other errors
    ErrorResponse.error = error;
    ErrorResponse.success = false;
    ErrorResponse.message = error.message || 'An unexpected error occurred';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updatePropertyInfo(req, res) {
  try {
    const propertyData = req.body;

    const property = await propertyService.updatePropertyInfo(req.params.id, propertyData);
    SuccessResponse.data = property;
    SuccessResponse.message = 'Property information updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updatePropertyImage(req, res) {
  try {
    await new Promise((resolve, reject) => {
      multiUploader(req, res, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const propertyId = req.params.id;
    
    // Handle optional fields according to documentation
    let imageToBeDeleted = [];
    if (req.body.imageToBeDeleted) {
      try {
        imageToBeDeleted = JSON.parse(req.body.imageToBeDeleted);
      } catch (parseError) {
        return res.status(StatusCodes.BAD_REQUEST).json({
          success: false,
          message: 'Invalid imageToBeDeleted format',
          error: 'imageToBeDeleted must be a valid JSON string'
        });
      }
    }

    // Extract files
    const thumbnailFile = req.files?.find((file) => file.fieldname === 'thumbnail');
    const imageFiles = req.files?.filter((file) => file.fieldname === 'image') || [];

    // Check if any changes are being made
    if (!thumbnailFile && imageFiles.length === 0 && imageToBeDeleted.length === 0) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'No changes detected',
        error: 'At least one change must be made: thumbnail, new images, or images to delete'
      });
    }

    // Update property images
    const property = await propertyService.updatePropertyImage(propertyId, {
      thumbnailFile,
      imageFiles,
      imageToBeDeleted,
    });
    
    SuccessResponse.data = property;
    SuccessResponse.message = 'Property images updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Error updating property images:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

// this will handle city and area filter
// if route.length === 1 then get all properties by city
// if route.length === 2 then get all properties by area
// export async function getPropertiesForAdminArchive(req, res) {
//   try {
//     let filterQueries = {
//       searchText: req.query.searchText,
//       minPrice: req.query.minPrice,
//       maxPrice: req.query.maxPrice,
//       gender: req.query.gender,
//       amenities: req.query.amenities,
//     };

//     const paginationQueries = {
//       page: req.query.page,
//       limit: req.query.limit,
//       sortBy: req.query.sortBy,
//       sortOrder: req.query.sortOrder,
//     };

//     const properties = await propertyService.getAllPropertiesForWeb(filterQueries, paginationQueries);
//     SuccessResponse.data = properties;
//     SuccessResponse.message = 'Properties fetched successfully';
//     return res.status(StatusCodes.OK).json(SuccessResponse);
//   } catch (error) {
//     if (error instanceof Prisma.PrismaClientValidationError) {
//       ErrorResponse.success = false;
//       delete ErrorResponse.data;
//       ErrorResponse.message = 'Invalid filter or query parameters.';
//       ErrorResponse.error = error.message
//         .replace(/\n+/g, ' ') // Replace newlines with spaces
//         .replace(/\s\s+/g, ' ') // Remove extra spaces
//         .trim();
//       return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
//     }

//     // Handle other types of errors
//     ErrorResponse.success = false;
//     ErrorResponse.message = 'Something went wrong while fetching properties.';
//     delete ErrorResponse.data;
//     ErrorResponse.error = error.message
//       .replace(/\n+/g, ' ') // Replace newlines with spaces
//       .replace(/\s\s+/g, ' ') // Remove extra spaces
//       .trim();
//     return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
//   }
// }

export async function getPropertiesForAdmin(req, res) {
  try {
    // const route = req.query.route.split("/");
    const { id: userId, roleId } = req.user;
    let filterQueries = {};
    filterQueries = {
      searchText: req.query.search || "",
    };

    if (req.query?.status && req.query.status.toUpperCase() !== 'ALL') {
      filterQueries.status = req.query.status.toUpperCase();
    }

    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };

    const properties = await propertyService.getAllPropertiesForAdmin(filterQueries, paginationQueries, userId, roleId);
    SuccessResponse.data = properties;
    SuccessResponse.message = 'Properties fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.log('error---', error);
    if (error instanceof Prisma.PrismaClientValidationError) {
      ErrorResponse.success = false;
      delete ErrorResponse.data;
      ErrorResponse.message = 'Invalid filter or query parameters.';
      ErrorResponse.error = error.message
        .replace(/\n+/g, ' ') // Replace newlines with spaces
        .replace(/\s\s+/g, ' ') // Remove extra spaces
        .trim();
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    // Handle other types of errors
    ErrorResponse.success = false;
    ErrorResponse.message = 'Something went wrong while fetching properties.';
    delete ErrorResponse.data;
    ErrorResponse.error = error.message
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .replace(/\s\s+/g, ' ') // Remove extra spaces
      .trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export const getFilteredProperties = async (req, res) => {
  try {
    const filterData = req.query;

    // Validate required pagination parameters
    if (!filterData.page || !filterData.limit) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Page and limit parameters are required',
        error: 'Missing required pagination parameters',
      });
    }

    // Validate numeric parameters
    const page = parseInt(filterData.page);
    const limit = parseInt(filterData.limit);

    if (isNaN(page) || isNaN(limit) || page < 1 || limit < 1) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Invalid pagination parameters',
        error: 'Page and limit must be positive integers',
      });
    }

    // Validate room type if provided
    if (filterData.roomType) {
      const validRoomTypes = ['SINGLE_BED', 'DOUBLE_BED', 'BALCONY'];
      if (!validRoomTypes.includes(filterData.roomType.toUpperCase())) {
        return res.status(StatusCodes.BAD_REQUEST).json({
          success: false,
          message: 'Invalid room type',
          error: `Room type must be one of: ${validRoomTypes.join(', ')}`,
        });
      }
    }

    // Validate rent range if provided
    if (filterData.minRent && isNaN(parseFloat(filterData.minRent))) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Invalid minimum rent value',
        error: 'minRent must be a valid number',
      });
    }

    if (filterData.maxRent && isNaN(parseFloat(filterData.maxRent))) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Invalid maximum rent value',
        error: 'maxRent must be a valid number',
      });
    }

    const result = await propertyService.getFilteredProperties(filterData);

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Filtered properties fetched successfully',
      ...result,
    });
  } catch (error) {
    console.error('Error in getFilteredProperties:', error);

    if (error.message.includes('City not found') || error.message.includes('Area not found')) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: error.message,
        error: 'Location not found',
      });
    }

    if (error instanceof Prisma.PrismaClientValidationError) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Invalid filter parameters',
        error: error.message.replace(/\n+/g, ' ').replace(/\s\s+/g, ' ').trim(),
      });
    }

    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: 'Failed to fetch filtered properties',
      error: error.message,
    });
  }
};

export async function getPropertiesForWeb(req, res) {
  try {
    const route = req.query.route.split('/');
    let filterQueries = {
      searchText: req.query.searchText,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      gender: req.query.gender,
      amenities: req.query.amenities,
    };
    if (route.length === 1) {
      filterQueries.city = route[0];
    }
    if (route.length === 2) {
      filterQueries.city = route[0];
      filterQueries.area = route[1];
    }

    if (req.query?.status && req.query.status.toUpperCase() !== 'ALL') {
      filterQueries.status = req.query.status.toUpperCase();
    }

    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };

    const properties = await propertyService.getAllPropertiesForWeb(filterQueries, paginationQueries);
    SuccessResponse.data = properties;
    SuccessResponse.message = 'Properties fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientValidationError) {
      ErrorResponse.success = false;
      delete ErrorResponse.data;
      ErrorResponse.message = 'Invalid filter or query parameters.';
      ErrorResponse.error = error.message
        .replace(/\n+/g, ' ') // Replace newlines with spaces
        .replace(/\s\s+/g, ' ') // Remove extra spaces
        .trim();
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    // Handle other types of errors
    ErrorResponse.success = false;
    ErrorResponse.message = 'Something went wrong while fetching properties.';
    delete ErrorResponse.data;
    ErrorResponse.error = error.message
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .replace(/\s\s+/g, ' ') // Remove extra spaces
      .trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getProperty(req, res) {
  try {
    const id = req.params.id;

    // Validate property ID
    if (!id || id.trim() === '') {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Property ID is required',
        error: 'Missing property ID parameter',
      });
    }

    const property = await propertyService.getProperty(id);

    // Check if property exists
    if (!property) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Property not found',
        error: 'No property found with the provided ID',
      });
    }

    // Check if property is approved/active (for public access)
    // if (property.status !== 'APPROVED' && property.status !== 'ACTIVATED') {
    //   return res.status(StatusCodes.NOT_FOUND).json({
    //     success: false,
    //     message: 'Property not available',
    //     error: 'Property is not currently available for viewing'
    //   });
    // }

    SuccessResponse.data = property;
    SuccessResponse.message = 'Property fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Error in getProperty:', error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return res.status(StatusCodes.NOT_FOUND).json({
          success: false,
          message: 'Property not found',
          error: 'No property found with the provided ID',
        });
      }
    }

    if (error instanceof Prisma.PrismaClientValidationError) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Invalid property ID format',
        error: error.message.replace(/\n+/g, ' ').replace(/\s\s+/g, ' ').trim(),
      });
    }

    ErrorResponse.success = false;
    ErrorResponse.message = 'Failed to fetch property';
    ErrorResponse.error = error.message;
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
  }
}

export async function getPropertyBySlug(req, res) {
  try {
    const slug = req.params.slug;

    // Validate slug parameter
    if (!slug || slug.trim() === '') {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Property slug is required',
        error: 'Missing property slug parameter',
      });
    }

    const property = await propertyService.getPropertyBySlug(slug);

    // Check if property exists
    if (!property) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Property not found',
        error: 'No property found with the provided slug',
      });
    }

    // Check if property is approved/active (for public access)
    if (property.status !== 'APPROVED' && property.status !== 'ACTIVATED') {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Property not available',
        error: 'Property is not currently available for viewing',
      });
    }

    SuccessResponse.data = property;
    SuccessResponse.message = 'Property fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Error in getPropertyBySlug:', error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return res.status(StatusCodes.NOT_FOUND).json({
          success: false,
          message: 'Property not found',
          error: 'No property found with the provided slug',
        });
      }
    }

    if (error instanceof Prisma.PrismaClientValidationError) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Invalid property slug format',
        error: error.message.replace(/\n+/g, ' ').replace(/\s\s+/g, ' ').trim(),
      });
    }

    ErrorResponse.success = false;
    ErrorResponse.message = 'Failed to fetch property';
    ErrorResponse.error = error.message;
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
  }
}

export async function deleteProperty(req, res) {
  try {
    const id = req.params.id;
    const property = await propertyService.deleteProperty(id);
    SuccessResponse.message = 'Property deleted successfully';
    SuccessResponse.data = property;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updateStatus(req, res) {
  try {
    const { status } = req.body;
    const property = await propertyService.updateStatus(req.params.id, status);
    SuccessResponse.data = property;
    SuccessResponse.message = 'Property status updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get properties for admin panel (simplified version without route requirements)
 */
export async function getPropertiesForAdminPanel(req, res) {
  try {
    const { q: searchText, page = 1, limit = 10, status = 'ACTIVE', sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const filterQueries = {
      searchText: searchText || '',
    };

    if (status && status.toUpperCase() !== 'ALL') {
      // Map 'ACTIVE' to 'ACTIVATED' for PropertyStatus enum
      const statusMapping = {
        ACTIVE: 'ACTIVATED',
        INACTIVE: 'DEACTIVATED',
      };
      filterQueries.status = statusMapping[status.toUpperCase()] || status.toUpperCase();
    }

    const paginationQueries = {
      page: parseInt(page),
      limit: parseInt(limit),
      sortBy,
      sortOrder,
    };

    const properties = await propertyService.getAllPropertiesForAdminPanel(filterQueries, paginationQueries);

    SuccessResponse.data = properties;
    SuccessResponse.message = 'Properties fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.success = false;
    ErrorResponse.message = 'Something went wrong while fetching properties.';
    ErrorResponse.error = error.message.replace(/\n+/g, ' ').replace(/\s\s+/g, ' ').trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Comprehensive Property Update API (v2)
 * Handles section-by-section updates from the edit property form
 * EXCLUDES owner updates - those are handled separately
 */
export async function updatePropertyComprehensive(req, res) {
  console.log('inside updatePropertyComprehensive');
  // Store uploaded images for cleanup in case of failure
  const uploadedPictures = [];

  try {
    // Parse FormData
    await new Promise((resolve, reject) => {
      multiUploader(req, res, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const propertyId = req.params.id;
    const data = JSON.parse(req.body.data);
    const files = req.files || [];

    // Validate property exists and user has permission
    const existingProperty = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        images: true,
        thumbnail: true,
        roomTypeImages: {
          include: {
            picture: true,
          },
        },
        amenities: true,
        nearbyPlaces: true,
        city: true,
        area: true,
      },
    });

    if (!existingProperty) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Property not found',
        error: 'No property found with the provided ID',
      });
    }

    // Group files by fieldname
    const filesGroupedByFieldname = files.reduce((acc, file) => {
      if (!acc[file.fieldname]) {
        acc[file.fieldname] = [];
      }
      acc[file.fieldname].push(file);
      return acc;
    }, {});

    // Determine update type and process accordingly
    let result = {};

    console.log(data);

    if (data.imageChanges?.propertyImages) {
      console.log('inside property images');
      // 1. Property Images Tab Update
      result = await handlePropertyImagesUpdate(existingProperty, data.imageChanges.propertyImages, filesGroupedByFieldname, uploadedPictures);
    } else if (data.imageChanges?.roomImages) {
      console.log('inside room images');
      // 2. Room Details Tab Update
      result = await handleRoomDetailsUpdate(existingProperty, data, filesGroupedByFieldname, uploadedPictures);
    } else if (data.amenities) {
      console.log('inside amenities');
      // 3. Amenities Tab Update
      result = await handleAmenitiesUpdate(existingProperty, data.amenities);
    } else if (data.nearbyPlaces) {
      console.log('inside nearby places');
      // 4. Nearby Places Tab Update
      result = await handleNearbyPlacesUpdate(existingProperty, data.nearbyPlaces);
    } else {
      console.log('inside basic info');
        // 5. Basic Info Tab Update
      result = await handleBasicInfoUpdate(existingProperty, data);
    }

    // Clean up local uploaded files after successful transaction
    await cleanupUploadedFiles(files);

    SuccessResponse.data = result;
    SuccessResponse.message = 'Property updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.log(error);
    console.error('Error in updatePropertyComprehensive:', error);

    // Cleanup all uploaded images from both Cloudinary and database
    await cleanupCloudinaryImages(uploadedPictures);

    // Cleanup local uploaded files
    await cleanupUploadedFiles(req.files);

    // Handle specific error types
    if (error.name === 'PrismaClientKnownRequestError') {
      if (error.code === 'P2025') {
        return res.status(StatusCodes.NOT_FOUND).json({
          success: false,
          message: 'Property not found',
          error: 'No property found with the provided ID',
        });
      }
    }

    ErrorResponse.success = false;
    ErrorResponse.message = 'Failed to update property';
    ErrorResponse.error = error.message;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

// Helper functions for different update types

async function handlePropertyImagesUpdate(property, imageChanges, files, uploadedPictures) {
  const { newImages, existingImages, deletedImages, thumbnailImageId } = imageChanges;

  // Upload new images
  let newImageIds = [];
  if (files.images && newImages?.length > 0) {
    const uploadedImages = await FileUpload.uploadFilesToCloudinary(files.images, `properties/${property.slug}/images`);

    for (const image of uploadedImages) {
      const picture = await createPicture({
        assetId: image.asset_id,
        publicId: image.public_id,
        secureUrl: image.secure_url,
        format: image.format,
        width: image.width,
        height: image.height,
        resourceType: image.resource_type,
      });
      uploadedPictures.push(picture);
      newImageIds.push(picture.id);
    }
  }

  // Handle thumbnail
  let thumbnailUpdate = {};
  if (files.thumbnail) {
    const [uploadedThumbnail] = await FileUpload.uploadFilesToCloudinary(files.thumbnail, `properties/${property.slug}/thumbnail`);
    const thumbnailPicture = await createPicture({
      assetId: uploadedThumbnail.asset_id,
      publicId: uploadedThumbnail.public_id,
      secureUrl: uploadedThumbnail.secure_url,
      format: uploadedThumbnail.format,
      width: uploadedThumbnail.width,
      height: uploadedThumbnail.height,
      resourceType: uploadedThumbnail.resource_type,
    });
    uploadedPictures.push(thumbnailPicture);
    thumbnailUpdate.thumbnailId = thumbnailPicture.id;
  } else if (thumbnailImageId) {
    thumbnailUpdate.thumbnailId = thumbnailImageId;
  }

  // Delete images
  if (deletedImages?.length > 0) {
    for (const imageId of deletedImages) {
      const image = await prisma.picture.findUnique({ where: { id: imageId } });
      if (image) {
        await FileUpload.deleteFileFromCloudinary(image.publicId);
        await prisma.picture.delete({ where: { id: imageId } });
      }
    }
  }

  // Update property
  const updatedProperty = await prisma.property.update({
    where: { id: property.id },
    data: {
      ...thumbnailUpdate,
      images: {
        ...(deletedImages?.length > 0 && { disconnect: deletedImages.map((id) => ({ id })) }),
        ...(newImageIds.length > 0 && { connect: newImageIds.map((id) => ({ id })) }),
      },
    },
    include: {
      images: true,
      thumbnail: true,
    },
  });

  return { property: updatedProperty };
}

async function handleRoomDetailsUpdate(property, data, files, uploadedPictures) {
  const { imageChanges, ...roomData } = data;
  const { roomImages } = imageChanges;

  // Update room configuration
  const roomUpdates = {
    singleBedCount: roomData.singleBedCount,
    doubleBedCount: roomData.doubleBedCount,
    balconyCount: roomData.balconyCount,
    singleBedRentWithDiscount: parseFloat(roomData.singleBedRentWithDiscount),
    singleBedRentWithoutDiscount: parseFloat(roomData.singleBedRentWithoutDiscount),
    doubleBedRentWithDiscount: parseFloat(roomData.doubleBedRentWithDiscount),
    doubleBedRentWithoutDiscount: parseFloat(roomData.doubleBedRentWithoutDiscount),
    balconyRentWithDiscount: parseFloat(roomData.balconyRentWithDiscount),
    balconyRentWithoutDiscount: parseFloat(roomData.balconyRentWithoutDiscount),
  };

  // Process room images for each room type
  const roomTypes = ['singleBed', 'doubleBed', 'balcony'];
  const roomTypeImages = [];

  for (const roomType of roomTypes) {
    if (roomImages[roomType]) {
      const { newImages, existingImages, deletedImages, thumbnailImageId } = roomImages[roomType];

      // Upload new images
      if (files[`${roomType}Images`] && newImages?.length > 0) {
        const uploadedImages = await FileUpload.uploadFilesToCloudinary(files[`${roomType}Images`], `properties/${property.slug}/${roomType}`);

        for (let i = 0; i < uploadedImages.length; i++) {
          const image = uploadedImages[i];
          const picture = await createPicture({
            assetId: image.asset_id,
            publicId: image.public_id,
            secureUrl: image.secure_url,
            format: image.format,
            width: image.width,
            height: image.height,
            resourceType: image.resource_type,
          });
          uploadedPictures.push(picture);

          roomTypeImages.push({
            roomType: roomType.toUpperCase().replace('BED', '_BED'),
            pictureId: picture.id,
            isThumbnail: i === 0, // First image as thumbnail
          });
        }
      }

      // Delete images
      if (deletedImages?.length > 0) {
        for (const imageId of deletedImages) {
          const image = await prisma.picture.findUnique({ where: { id: imageId } });
          if (image) {
            await FileUpload.deleteFileFromCloudinary(image.publicId);
            await prisma.picture.delete({ where: { id: imageId } });
          }
        }
      }
    }
  }

  // Update property with room configuration and images
  const updatedProperty = await prisma.property.update({
    where: { id: property.id },
    data: {
      ...roomUpdates,
      ...(roomTypeImages.length > 0 && {
        roomTypeImages: {
          create: roomTypeImages,
        },
      }),
    },
    include: {
      roomTypeImages: {
        include: {
          picture: true,
        },
      },
    },
  });

  return { property: updatedProperty };
}

async function handleAmenitiesUpdate(property, amenities) {
  const updatedProperty = await prisma.property.update({
    where: { id: property.id },
    data: {
      amenities: {
        set: [], // Disconnect all existing amenities
        connect: amenities.map((amenity) => ({ id: amenity })),
      },
    },
    include: {
      amenities: true,
    },
  });

  return { property: updatedProperty };
}

async function handleNearbyPlacesUpdate(property, nearbyPlaces) {
  // Delete existing nearby places
  await prisma.nearbyPlace.deleteMany({
    where: { propertyId: property.id },
  });

  // Create new nearby places
  const updatedProperty = await prisma.property.update({
    where: { id: property.id },
    data: {
      nearbyPlaces: {
        create: nearbyPlaces.map((place) => {
          return {
            name: place.name.trim(),
            distance: parseFloat(place.distance),
            unit: place.unit,
          };
        }),
      },
    },
    include: {
      nearbyPlaces: true,
    },
  });

  return { property: updatedProperty };
}

async function handleBasicInfoUpdate(property, data) {
  console.log(data);
  const updatedProperty = await prisma.property.update({
    where: { id: property.id },
    data: {
      name: data.name,
      address: data.address,
      description: data.description,
      size: data.size,
      type: data.type ,
      gender: data.gender,
      numberOfRooms: data.numberOfRooms, // Changed from rooms to numberOfRooms
      furnishing: data.furnishing,
      legalDocumentAvailability: data.legalDocumentAvailability, // Changed from legalDocuments to legalDocumentAvailability
      pricePerWithDiscount: parseFloat(data.pricePerWithDiscount),
      pricePerWithoutDiscount: parseFloat(data.pricePerWithoutDiscount),
      latitude: data.latitude?.toString(),
      longitude: data.longitude?.toString(),
      zipCode: data.zipCode,
      ...(data.city && { cityId: data.city }),
      ...(data.area && { areaId: data.area }),
    },
    include: {
      city: true,
      area: true,
    },
  });

  return { property: updatedProperty };
}
