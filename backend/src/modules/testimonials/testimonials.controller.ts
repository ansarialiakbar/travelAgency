import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response";
import type {
  CreateTestimonialBody,
  ListTestimonialsQuery,
  UpdateTestimonialBody,
} from "./testimonials.schema";
import {
  createTestimonial,
  deleteTestimonial,
  listAdminTestimonials,
  listPublicTestimonials,
  updateTestimonial,
} from "./testimonials.service";

export async function listPublicTestimonialsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ListTestimonialsQuery;
    const testimonials = await listPublicTestimonials({
      featured: query.featured,
    });
    sendSuccess(res, {
      message: "Testimonials fetched successfully",
      data: testimonials,
      meta: { total: testimonials.length },
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdminTestimonialsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const testimonials = await listAdminTestimonials();
    res.status(200).json({ status: "ok", testimonials });
  } catch (err) {
    next(err);
  }
}

export async function createTestimonialHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const testimonial = await createTestimonial(
      req.body as CreateTestimonialBody
    );
    res.status(201).json({ status: "ok", testimonial });
  } catch (err) {
    next(err);
  }
}

export async function updateTestimonialHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const testimonial = await updateTestimonial(
      req.params.id,
      req.body as UpdateTestimonialBody
    );
    res.status(200).json({ status: "ok", testimonial });
  } catch (err) {
    next(err);
  }
}

export async function deleteTestimonialHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await deleteTestimonial(req.params.id);
    res.status(200).json({
      status: "ok",
      message: "Testimonial deleted successfully",
    });
  } catch (err) {
    next(err);
  }
}
