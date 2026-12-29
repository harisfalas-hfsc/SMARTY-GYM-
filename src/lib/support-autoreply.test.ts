import { describe, expect, it } from "vitest";
import { classifySupportMessage, escalationMessage } from "./support-autoreply";

describe("support auto-responder", () => {
  it("answers the choice between Workout of the Day and manual generation", () => {
    const answer = classifySupportMessage(
      "Testing support",
      "Can I subscribe to Workout of the Day but also create a workout?",
    );

    expect(answer?.label).toBe("Workout of the Day or manual workouts");
    expect(answer?.body).toContain("on the same day");
    expect(answer?.body).toContain("does not count against this allowance");
    expect(answer?.body).not.toContain("manual generation is paused");
  });

  it("recognises alternative wording for the same question", () => {
    const answer = classifySupportMessage(
      "WOD subscription",
      "Do I still get 2 workouts I can generate myself?",
    );

    expect(answer?.topic).toBe("subscription");
    expect(answer?.score).toBe(10);
  });

  it.each([4, 5, 6])("uses the configured allowance %i in support answers", (limit) => {
    const answer = classifySupportMessage("WOD", "Can I generate another workout?", limit);
    expect(answer?.body).toContain(`up to ${limit} Smarty Coach-built workouts per day`);
    const membership = classifySupportMessage("Membership", "What does my premium membership include?", limit);
    expect(membership?.body).toContain(`up to ${limit} Smarty Coach-built workouts per day`);
  });

  it("keeps a general WOD question on the WOD explanation", () => {
    const answer = classifySupportMessage("Question", "What is the Workout of the Day?");

    expect(answer?.topic).toBe("wod");
    expect(answer?.body).toContain("same session for every member");
  });

  it("keeps internal automation and reply limits out of member-facing escalation copy", () => {
    const message = escalationMessage();

    expect(message).toContain("forwarded your request to the administrator");
    expect(message).not.toContain("automatically");
    expect(message).not.toContain("up to twice");
    expect(message).not.toContain("third message");
  });
});
