CREATE TABLE IF NOT EXISTS "gallery_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url" text NOT NULL,
	"caption" text,
	"alt" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint

INSERT INTO "gallery_photos" ("url", "caption", "alt", "sort_order") VALUES
  ('https://images.unsplash.com/photo-1517836357463-d25dfea3440a?auto=format&fit=crop&w=800&q=80', 'Weight training area', 'Dumbbells and weight plates on rack', 1),
  ('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80', 'Cardio zone', 'Treadmills in a bright gym', 2),
  ('https://images.unsplash.com/photo-1598923042068-c682acd82cf4?auto=format&fit=crop&w=800&q=80', 'Group class', 'Members in a fitness class', 3),
  ('https://images.unsplash.com/photo-15303778299-e98ebfb7efc0?auto=format&fit=crop&w=800&q=80', 'Strength machines', 'Cable machine station', 4),
  ('https://images.unsplash.com/photo-1581009146145-5efc974687f4?auto=format&fit=crop&w=800&q=80', 'Free weights', 'Barbell and plates', 5);--> statement-breakpoint
