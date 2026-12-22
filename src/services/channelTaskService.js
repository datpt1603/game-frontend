import { apiRequest } from "@/lib/api";

export function getChannelTasks() {
  return apiRequest("/channel-tasks", { method: "GET" });
}

export function claimChannelTask(taskKey) {
  return apiRequest("/channel-tasks/claim", {
    method: "POST",
    body: JSON.stringify({ task_key: taskKey }),
  });
}
