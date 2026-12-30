import type { NextFunction, Request, Response } from "express";
import { Contact } from "../../model/ContactModel";



export const getcontact = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 25, 100);

    const read = req.query.read;

    const filter: any = {};

    if (read) {
      filter.read = read === "true";
    }

    const skip = (page - 1) * limit;

    const [contacts, total] = await Promise.all([
      Contact.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Contact.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Contacts fetched successfully",
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
      data: contacts,
    });

  } catch (error) {
    next(error);
  }
};



export const markContactRead = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    const contact = await Contact.findByIdAndUpdate(
      id,{ read: true });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Contact marked as read",
      data: contact,
    });

  } catch (error) {
    next(error);
  }
};


