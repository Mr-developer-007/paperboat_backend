import type { NextFunction, Request, Response } from "express";
import { redisClient } from "../../helper/redis";
import Year from "../../model/yearModel";
import State from "../../model/stateModel";
import Exam from "../../model/examModels";
import Paper from "../../model/paperModel";
import Notes from "../../model/notesSchema";
import Article from "../../model/articleModel";
import { title } from "process";
import Editor from "../../model/editorModel";
import { Contact } from "../../model/ContactModel";
import { QandA } from "../../model/Questions.model";


export const getYears = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const key = "year";

    const saved = await redisClient.get(key);

 
    if (saved) {
      return res.status(200).json({
        success: true,
        year: JSON.parse(saved)
      });
    }

   
    const getitem = await Year.find().sort({year:-1 });

   
    await redisClient.set(key, JSON.stringify(getitem),{  EX: 3600});

    return res.status(200).json({
      success: true,
      year: getitem,
     
    });

  } catch (error) {
    next(error);
  }
};


export const getStates= async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const key = "state";

    const saved = await redisClient.get(key);

 
    if (saved) {
      return res.status(200).json({
        success: true,
        state: JSON.parse(saved)
      });
    }

   
    const getitem = await State.find();

   
    await redisClient.set(key, JSON.stringify(getitem),{  EX: 3600});

    return res.status(200).json({
      success: true,
      state: getitem,
     
    });

  } catch (error) {
    next(error);
  }
};



export const getExams= async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const key = "exam";

    const saved = await redisClient.get(key);

 
    if (saved) {
      return res.status(200).json({
        success: true,
        exam: JSON.parse(saved)
      });
    }

   
    const getitem = await Exam.find().populate("state");

   
    await redisClient.set(key, JSON.stringify(getitem),{  EX: 3600});

    return res.status(200).json({
      success: true,
      exam: getitem,
     
    });

  } catch (error) {
    next(error);
  }
};


export const getTopViewPaper = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const key = "toppaper";

    const saved = await redisClient.get(key);
    if (saved) {
      return res.json({
        success: true,
        papers: JSON.parse(saved),
      });
    }

const papers = await Paper.find()
  .sort({ views: -1 })
  .limit(10).select(" -images ").populate("agency state year");
    await redisClient.set(key, JSON.stringify(papers),{
      EX:60*60
    });

    res.json({
      success: true,
      papers,
    });

  } catch (error) {
    next(error);
  }
};

export const getfullpaper= async( req: Request,res: Response,next: NextFunction)=>{
try {
  const {slug} =  req.params;

  const paper = await Paper.findOne({slug}).populate("agency state year");

  if(!paper){
    return res.status(400).json({success:false,message:"paper not found"})
  }
paper.view = Number(paper?.view) +1 
 await paper.save()

   return res.status(200).json({
    success:true,
    paper
   })

} catch (error) {
  next(error)
}
}

export const getPaper = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 18;
    const skip = limit * (page - 1);

    const { state, year, search } = req.query;

    const filter: any = {};

    if (state) {
      filter.state = state;
    }

    if (year) {
      filter.year = year;
    }

    // Search by title or description
    if (search && typeof search === "string") {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } }
      ];
    }

    const [total, papers] = await Promise.all([
      Paper.countDocuments(filter),

      Paper.find(filter)
        .select("-images")
        .populate("agency state year")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
    ]);

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
      papers
    });

  } catch (error) {
    next(error);
  }
};




export const getTopViewNotes= async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const key = "top-notes";

    const saved = await redisClient.get(key);
    if (saved) {
      return res.json({
        success: true,
        notes: JSON.parse(saved),
      });
    }

const notes = await Notes.find()
  .sort({ views: -1 })
  .limit(10).populate("user","name ").select("-imgs");
  
    await redisClient.set(key, JSON.stringify(notes),{
      EX:60*60
    });

    res.json({
      success: true,
      notes,
    });

  } catch (error) {
    next(error);
  }
};



export const getPdfLink= async( req: Request,res: Response,next: NextFunction)=>{
try {
  
const notesId = req.params.id;

const notes = await Notes.findByIdAndUpdate(
  notesId,
  { $inc: { view: 1 } },
  { new: true }
).populate("user","username name  about image contactlinks");

if(!notes){
return res.status(404).json({success:false,message:"notes not found"})
}

return res.status(200).json({success:true,notes})






} catch (error) {
  next(error)
}
}


export const getTopViewArticles = async (
  req: Request,
  res: Response,
  next: NextFunction
) => { 
  try {
    const key = "toparticles";

    const saved = await redisClient.get(key);
    if (saved) {
      return res.json({
        success: true,
        articles: JSON.parse(saved),
      });
    }

const articles = await Article.find({ status:"published"})
  .sort({ views: -1 })
  .limit(10).select(" -fulldis -tags -views -readingTime").populate("editor","name");




    await redisClient.set(key, JSON.stringify(articles),{
      EX:60*60
    });

    res.json({
      success: true,
      articles,
    });

  } catch (error) {
    next(error);
  }
};





export const getallQuestion = async (
  req: Request,
  res: Response,
  next: NextFunction
) => { 
  try {
    const key = "allQuestion";

    const saved = await redisClient.get(key);
    if (saved) {
      return res.json({
        success: true,
        questions: JSON.parse(saved),
      });
    }

const questions = await QandA.find()




    await redisClient.set(key, JSON.stringify(questions),{
      EX:60*60*10
    });

    res.json({
      success: true,
      questions,
    });

  } catch (error) {
    next(error);
  }
};







export const getFullArticle = async ( req: Request,res: Response,next: NextFunction)=>{
  try {
  const {slug} =  req.params;

  const article = await Article.findOne({slug, status:"published"}).populate("editor","name username profile");

  if(!article){
    return res.status(400).json({success:false,message:"article not found"})
  }
article.views = Number(article?.views) +1 
 await article.save()

   return res.status(200).json({
    success:true,
    article
   })

} catch (error) {
  next(error)
}
}


export const getArticles = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { page = 1, search } = req.query;

    const limit = 20;
    const currentPage = Math.max(1, Number(page) || 1);
    const skip = limit * (currentPage - 1);

    const filter: any = {
      status:"published"
    };

    // Search by title, category, and tags
    if (search && typeof search === "string" && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");

      filter.$or = [
        { title: searchRegex },
        { category: searchRegex },
        { tags: searchRegex },
      ];
    }

    // Total articles
    const total = await Article.countDocuments(filter);

    // Fetch articles
    const articles = await Article.find(filter)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .select("-fulldis -tags -views -readingTime")
      .populate("editor", "name");

    res.status(200).json({
      success: true,
      page: currentPage,
      total,
      totalPages: Math.ceil(total / limit),
      articles,
    });
  } catch (error) {
    next(error);
  }
};



export const getViewNotes= async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
   const page = req.query.page || 1
    const search = req.query.search || ""
        const limit = 20;
    const currentPage = Math.max(1, Number(page) || 1);
    const skip = limit * (currentPage - 1);
   

    const filter: any = {
     
    };

  
    if (search && typeof search === "string" && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");

      filter.title=searchRegex
      
       
      
    }


     const total = await Notes.countDocuments(filter);

    

const notes = await Notes.find(filter).skip(skip)
      .limit(limit).select("-imgs")
  .sort({ views: -1 })
  .populate("user","name ");
  
    

    res.json({
      success: true,
      page: currentPage,
      total,
      totalPages: Math.ceil(total / limit),
      notes,
    });

  } catch (error) {
    next(error);
  }
};



export const GetEditor=async (req: Request,res: Response, next: NextFunction)=>{
  try {
    const {username} = req.params

    const editor = await Editor.findOne({username}).select("-articles -password");

    if(!editor){
      return res.status(401).json({success:false,message:"User not found"})
    }

  
const articles = await Article.find({
  editor: editor._id,
})
  .select("-fulldis -tags -views -readingTime")
  .populate("editor", "name");
    return res.status(200).json({success:true,editor,articles});



  } catch (error) {
    next(error)
  }
}



export const FormPageSubmit =async (req: Request,res: Response, next: NextFunction)=>{
  try {

      const {name,email,subject,message} = req.body


      if(!name.trim()  || !email.trim()  || !subject.trim()  || !message.trim() ){

return res.status(400).json({
        success: false,
        message: "All details are required",
      });
    
    }


     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

       await Contact.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
    });

  } catch (error) {
    next(error)
  }
}


