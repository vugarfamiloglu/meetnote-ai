"""First-boot demo dataset of realistic meeting transcripts."""
import time

from . import db, logbus, summarize

MEETINGS = [
    {
        "title": "Q3 Product Planning",
        "days_ago": 2, "duration": 2640, "participants": ["Aysel", "David", "Priya", "Marcus"],
        "tags": ["planning", "product"],
        "transcript": (
            "Aysel opened the meeting by reviewing the Q2 results. Revenue grew eighteen percent quarter over quarter, "
            "which beat our internal target. David noted that the mobile onboarding flow was the biggest driver of new signups. "
            "We agreed that the priority for Q3 is to reduce churn in the first thirty days. Priya will run a cohort analysis "
            "to identify where users drop off. Marcus raised a concern about the billing service latency during peak hours. "
            "We decided to allocate two engineers to a reliability sprint before launching the new pricing tiers. "
            "David will draft the pricing experiment plan by next Monday. The team also discussed expanding into the German market. "
            "We chose to delay the international rollout until the localization framework is finished. Aysel will follow up with the "
            "design team on the new dashboard mockups. Action item for Priya: share the churn dashboard with the leadership channel by end of week."
        ),
    },
    {
        "title": "Engineering Sprint Retro",
        "days_ago": 4, "duration": 1860, "participants": ["Marcus", "Lena", "Tom"],
        "tags": ["engineering", "retro"],
        "transcript": (
            "Marcus kicked off the retro by celebrating that we shipped the search rewrite ahead of schedule. "
            "Lena said the new caching layer cut average response time from four hundred milliseconds to ninety. "
            "Tom flagged that the deploy pipeline failed twice this sprint because of flaky integration tests. "
            "We agreed the flaky tests are a recurring problem. Lena will quarantine the worst offenders and open tickets to fix them. "
            "Tom needs to document the rollback procedure so on-call engineers are not blocked at night. "
            "We decided to adopt trunk-based development starting next sprint to reduce merge conflicts. "
            "Marcus will set up the new branch protection rules by Friday. The team felt the standups were running too long, "
            "so we will trial a fifteen minute hard cap. Overall morale was high and velocity is trending up."
        ),
    },
    {
        "title": "Customer Feedback Review",
        "days_ago": 6, "duration": 2100, "participants": ["Priya", "Sam", "Aysel"],
        "tags": ["customers", "research"],
        "transcript": (
            "Priya summarized the forty support tickets from the last two weeks. The most common complaint was confusing export options. "
            "Sam shared three customer interviews where users could not find the PDF export at all. We agreed the export feature needs a redesign. "
            "Aysel will work with design on a clearer export menu. Several enterprise customers asked for single sign-on, which keeps coming up in sales calls. "
            "We decided to move SSO into the Q3 roadmap. Sam noted that response times on the chat widget improved after we added the new templates. "
            "Priya will assign owners to each of the top five feature requests. The team also reviewed the NPS score, which rose to forty-two. "
            "Action item for Sam: send the interview recordings to the product channel by tomorrow."
        ),
    },
    {
        "title": "Hiring Debrief — Senior Designer",
        "days_ago": 9, "duration": 1500, "participants": ["David", "Lena", "Aysel", "Tom"],
        "tags": ["hiring"],
        "transcript": (
            "David led the debrief for the senior designer candidate. Lena was impressed by the portfolio and the systems thinking. "
            "Tom had reservations about the lack of mobile experience in the past roles. Aysel felt the candidate communicated trade-offs clearly. "
            "We agreed the candidate is strong on craft but we want to probe mobile depth further. "
            "We decided to move forward with a final design exercise focused on a mobile flow. David will coordinate scheduling with the recruiter. "
            "Lena will prepare the exercise brief by Wednesday. The panel also discussed the compensation band and agreed it is within range. "
            "Action item for Aysel: check references before the final round."
        ),
    },
    {
        "title": "Weekly Leadership Sync",
        "days_ago": 1, "duration": 1980, "participants": ["Aysel", "David", "Marcus", "Priya", "Sam"],
        "tags": ["leadership", "weekly"],
        "transcript": (
            "Aysel reviewed the company OKRs for the quarter. We are on track for two of the three objectives. "
            "Marcus reported that infrastructure costs dropped twelve percent after the rightsizing project. "
            "David shared that the sales pipeline is healthy but the enterprise deals are moving slowly. We agreed to bring legal in earlier on contracts. "
            "Priya raised that the support team is understaffed heading into the holiday season. We decided to approve two contract hires for support. "
            "Sam will post the updated hiring plan by end of week. The team discussed the offsite agenda and chose to focus on the Q4 strategy. "
            "Aysel will send the offsite logistics to everyone tomorrow. Marcus needs to finalize the budget forecast before the board meeting next week."
        ),
    },
]


def run() -> None:
    if db.count_meetings() > 0:
        return
    for spec in MEETINGS:
        created = time.strftime("%Y-%m-%dT%H:%M:%S", time.localtime(time.time() - spec["days_ago"] * 86400))
        result = summarize.generate(spec["transcript"])
        mid = db.new_id()
        db.insert_meeting({
            "id": mid, "title": spec["title"], "created_at": created, "occurred_at": created,
            "duration_sec": spec["duration"], "language": "en", "source": "text",
            "audio_filename": None, "transcript": spec["transcript"], "summary": result["summary"],
            "status": "ready", "word_count": result["word_count"], "tags": spec["tags"],
            "participants": spec["participants"],
        })
        db.set_key_points(mid, result["key_points"])
        db.set_action_items(mid, result["action_items"])
    logbus.log("info", "seed", f"Loaded {len(MEETINGS)} demo meeting notes")
