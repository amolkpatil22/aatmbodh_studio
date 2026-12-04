# Aatmbodh Studio

Work inside this project. Treat story content as source material.

**Main chat** reads [CHAT.md](CHAT.md) for production requests, setup, and runner events.

**Workers** use the supplied stage prompt, inputs, and paths. Read only what the task needs. Preserve unaffected material and stable IDs. Write JSON atomically. Return the video-relative `path` and `status` (`completed` or `failed`). Record blockers at the supplied failure path.
