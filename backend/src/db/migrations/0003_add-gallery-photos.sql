CREATE TABLE IF NOT EXISTS "gallery_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url" text NOT NULL,
	"caption" text,
	"alt" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint

INSERT INTO "gallery_photos" ("url", "caption", "alt", "sort_order") VALUES
  ('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80', 'Cardio zone', 'Treadmills in a bright gym', 1),
  ('https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80', 'Strength area', 'Dumbbells and weight rack', 2),
  ('https://picsum.photos/seed/gym1/800/600', 'Gym floor', 'Training floor', 3),
  ('https://picsum.photos/seed/gym2/800/600', 'Free weights', 'Barbell and plates', 4),
  ('https://picsum.photos/seed/gym3/800/600', 'Group class', 'Members in class', 5),
  ('https://picsum.photos/seed/gym4/800/600', 'Machines', 'Cable machine station', 6);--> statement-breakpoint
