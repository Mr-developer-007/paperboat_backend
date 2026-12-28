import mongoose, { Document, model, Schema } from "mongoose";


interface INotes extends Document{
    title:string;
    thumbnail:string;
    imgs:string[];
    user:Schema.Types.ObjectId;
view:Number;
}


const notesSchema = new Schema<INotes>({
    title:{
        type:String,
        required:true,
    },
    view:{
        type:Number,
        default:0
    },
    thumbnail:{
        type:String,
         required:true
    },
    imgs:[
        {type:String}
    ],

    user:{
        type:Schema.Types.ObjectId,
        ref:"NoteUser"
    }

},{
    timestamps:true
})


const Notes = model<INotes>("Note",notesSchema)

export default Notes;