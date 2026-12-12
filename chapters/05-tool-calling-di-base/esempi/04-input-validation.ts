/**
 * Validate a tool's input with a richer Zod schema.
 *
 * The book_hotel schema restricts the values it accepts: dates in
 * YYYY-MM-DD format, between 1 and 10 guests, and a fixed list of
 * room types, with a default. invoke() rejects invalid input
 * before the tool function runs.
 *
 * Run with:
 *   npx tsx chapters/05-tool-calling-di-base/esempi/04-input-validation.ts
 */
import { tool, ToolInputParsingException } from "@langchain/core/tools";
import { z } from "zod";

const bookingSchema = z.object({
  city: z.string().describe("City where the hotel is located"),
  checkIn: z.iso.date().describe("Check-in date, in YYYY-MM-DD format"),
  checkOut: z.iso.date().describe("Check-out date, in YYYY-MM-DD format"),
  numGuests: z.number().int().min(1).max(10).describe("Number of guests, from 1 to 10"),
  roomType: z.enum(["standard", "deluxe", "suite"]).default("standard").describe("Type of room"),
});

const bookHotel = tool(
  ({ city, checkIn, checkOut, numGuests, roomType }) => {
    // In a real application, this would call a booking API.
    const confirmation = "ABC123";
    return (
      `Hotel booked successfully! Confirmation: ${confirmation}. ` +
      `${numGuests} guests, ${roomType} room in ${city} from ${checkIn} to ${checkOut}.`
    );
  },
  {
    name: "book_hotel",
    description: "Book a hotel room in a city for the given dates and number of guests.",
    schema: bookingSchema,
  },
);

// ---------------------------------------------------------------------------
// Valid input
// ---------------------------------------------------------------------------

console.log(
  await bookHotel.invoke({
    city: "Paris",
    checkIn: "2024-12-25",
    checkOut: "2024-12-28",
    numGuests: 2,
    roomType: "deluxe",
  }),
);

// roomType is omitted: the schema fills in "standard".
console.log(
  await bookHotel.invoke({
    city: "Rome",
    checkIn: "2025-03-10",
    checkOut: "2025-03-12",
    numGuests: 3,
  }),
);

// ---------------------------------------------------------------------------
// Invalid input
// ---------------------------------------------------------------------------

try {
  await bookHotel.invoke({
    city: "Paris",
    checkIn: "25/12/2024", // wrong date format
    checkOut: "2024-12-28",
    numGuests: 20, // too many guests
  });
} catch (error) {
  if (!(error instanceof ToolInputParsingException)) throw error;
  console.log(`\n${error.message}`);
}
