import express from "express";
import { generateQandA, getcontact, markContactRead } from "../../controller/admin/contact.controller";

const route = express.Router();


route.get("/all",getcontact)
route.patch("/read/:id", markContactRead);
route.post("/create/question",generateQandA)


export default route