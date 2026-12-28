import type { NextFunction, Request, Response } from "express";
import sharp from "sharp";
import { DeleteR2Image, UploadR2Image, UploadR2PDF } from "../../helper/UploadImage";
import NoteUser from "../../model/notesUser";
import Notes from "../../model/notesSchema";





export const createNotesUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, about, contactlinks } = req.body;

    let img = "";

    if (req.file) {
      const webpBuffer = await sharp(req.file.buffer)
        .webp({ quality: 80 })
        .toBuffer();

      const filename = `notes-user/${crypto.randomUUID()}.webp`;

      await UploadR2Image(filename, webpBuffer);

      img = `${process.env.R2_PUBLIC_URL}/${filename}`;
    }

    const notesUser = await NoteUser.create({
      name,
      about,
      image: img,
      contactlinks: contactlinks
        ? JSON.parse(contactlinks)
        : [],
    });

    return res.status(201).json({
      success: true,
      message: "Notes user created successfully",
      notesUser,
    });
  } catch (error) {
    next(error);
  }
};


export const getNotesUser = async( req: Request,res: Response,next: NextFunction)=>{
  try {
    const users = await NoteUser.find();
 return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error)
  }

}

export const getNoteUser= async( req: Request,res: Response,next: NextFunction)=>{
  try {
const userId = req.params.id;

  const user = await NoteUser.findById(userId);
  
  
return res.status(200).json({success:true,user})
  } catch (error) {
    next(error)
  }
}

export const DeleteUser = async(req:Request,res:Response,next:NextFunction)=>{
  try {
    
    const userId = req.params.id;
     if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

  const user = await NoteUser.findById(userId);

  if(!user){
    return res.status(404).json({
        success: false,
        message: "User not found",
      }); 
  }
 if (user.notes && user.notes.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete user because this user has notes",
      });
    }

 if (user.image) {
      try {
        await DeleteR2Image(user.image);
      } catch (error) {
        console.error("R2 image deletion failed:", error);

        return res.status(500).json({
          success: false,
          message: "Failed to delete user image",
        });
      }
    }

await user.deleteOne()
return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });

  } catch (error) {
    next(error)
  }
}




export const CreateNotes =async( req: Request,res: Response,next: NextFunction)=>{
 const files: any = req.files;

   try {
        let thumbnail = ""; 
         let images: string[] = [];
    const {title,user,} = req.body
if(!title || !user){
  return res.status(200).json({success:false,message:"title and user Required"})
}


    const notesUser = await NoteUser.findById(user);
    if(!notesUser){
      return res.status(404).json({success:false,message:"user not found"})
    }
    if(!files.thumbnail.length || !files.images.length ){
return res.status(404).json({success:false,message:"thumbnail and PDF require"})
    }


           if(files.thumbnail || files.thumbnail.length > 0){
const webpBuffer = await sharp(files.thumbnail[0].buffer)
         .webp({
           quality: 80,
         })
         .toBuffer();

const filename = `notes-thumb/${crypto.randomUUID()}.webp`;

await UploadR2Image(filename,webpBuffer)
      thumbnail =  `${process.env.R2_PUBLIC_URL}/${filename}`;
           }

      




         if (files?.images && files.images.length > 0) {
        images = await Promise.all(
          files.images.map(async (file: any) => {
            const webpBuffer = await sharp(file.buffer)
              .webp({
                quality: 80,
              })
              .toBuffer();
      
            const filename = `notes-img/${crypto.randomUUID()}.webp`;
      
            await UploadR2Image(filename, webpBuffer);
      
            return `${process.env.R2_PUBLIC_URL}/${filename}`;
          })
        );
      }

const note = await Notes.create({title,user,imgs:images,thumbnail})

note.populate("user","name,image")

     
return res.status(201).json({success:true,message:"Notes Added",note})

  } catch (error) {
    console.log(error)
    next(error)
  }
}



export const getNotes = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 10));
    const search = (req.query.search as string) || "";

    const skip = (page - 1) * limit;

    // Search by title
    const filter: any = {};

    if (search.trim()) {
      filter.title = {
        $regex: search.trim(),
        $options: "i",
      };
    }

    const [notes, totalNotes] = await Promise.all([
      Notes.find(filter)
        .populate("user", "name image")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Notes.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      notes,
      pagination: {
        totalNotes,
        currentPage: page,
        totalPages: Math.ceil(totalNotes / limit),
        limit,
        hasNextPage: page < Math.ceil(totalNotes / limit),
        hasPrevPage: page > 1,
      },
    });

  } catch (error) {
    next(error);
  }
};


export const DeleteNotes = async (req: Request,res: Response,next: NextFunction)=>{
try {
  const noteId = req.params.id 

const note = await Notes.findById(noteId);

if(!note){
  return res.status(404).json({success:false,message:"Notes not Found"})
}

if(note.thumbnail){
   await DeleteR2Image(note.thumbnail)
}
if (note.imgs?.length > 0) {
  await Promise.all(
    note.imgs.map((img) => DeleteR2Image(img))
  );
}

await note.deleteOne()


return res.status(200).json({success:true,message:"Notes deleted"})
} catch (error) {
  next(error)
}
}



export const upDateNotes = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const files: any = req.files;

    let thumbnail = "";
    let newImages: string[] = [];

    const notesId = req.params.id;
    const { title, user, deleteimage } = req.body;

    if (!title || !user) {
      return res.status(400).json({
        success: false,
        message: "title and user required",
      });
    }

    const note = await Notes.findById(notesId);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Notes not Found",
      });
    }


    if (files?.thumbnail?.length > 0) {
      const webpBuffer = await sharp(files.thumbnail[0].buffer)
        .webp({ quality: 80 })
        .toBuffer();

      const filename = `notes-thumb/${crypto.randomUUID()}.webp`;

      await UploadR2Image(filename, webpBuffer);

      thumbnail = `${process.env.R2_PUBLIC_URL}/${filename}`;
    }

    // Upload new images
    if (files?.images?.length > 0) {
      newImages = await Promise.all(
        files.images.map(async (file: any) => {
          const webpBuffer = await sharp(file.buffer)
            .webp({ quality: 80 })
            .toBuffer();

          const filename = `notes-img/${crypto.randomUUID()}.webp`;

          await UploadR2Image(filename, webpBuffer);

          return `${process.env.R2_PUBLIC_URL}/${filename}`;
        })
      );
    }

    // Delete old thumbnail and update
    if (thumbnail) {
      const oldThumbnail = note.thumbnail;

      note.thumbnail = thumbnail;

      if (oldThumbnail) {
        await DeleteR2Image(oldThumbnail);
      }
    }

    // Parse deleted images safely
    const deleteimageArray: string[] = deleteimage
      ? JSON.parse(deleteimage)
      : [];

    // Delete selected old images
    if (deleteimageArray.length > 0) {
      await Promise.all(
        deleteimageArray.map((img: string) => DeleteR2Image(img))
      );

      note.imgs = note.imgs.filter(
        (img) => !deleteimageArray.includes(img)
      );
    }

    // Add new images
    note.imgs = [...note.imgs, ...newImages];

    // Update details
    note.title = title;
    note.user = user;

    await note.save();

    return res.status(200).json({
      success: true,
      message: "Notes updated successfully",
      note,
    });

  } catch (error) {
    next(error);
  }
};





