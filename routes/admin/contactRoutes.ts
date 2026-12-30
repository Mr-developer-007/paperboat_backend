import express from "express";
import { getcontact, markContactRead } from "../../controller/admin/contact.controller";

const route = express.Router();


route.get("/all",getcontact)
route.patch("/read/:id", markContactRead);



export default route