# Ahmed's AI Platform

"Vibe Coding & Working with Gen AI APIs (Day 2)" lab assignment. 

GitHub Repo: https://github.com/AhmedAdelMohamedAbouhussein/-Ahmed-s-AI-Platform

<div style="text-align: center;">
  <img src="assets/Dashboard.png"/>
</div>

---

## 📋 Core Lab Assignments

### 1. Create a developer account and generate an API key
**What I did:** I created accounts and generated free-tier API keys for OpenAI, Google Gemini, and Groq.  
**How I did it:** I stored these API keys securely in a `.env` file in the backend. I utilized `dotenv` to load these variables securely into the Node.js Express server so they are never exposed to the frontend.

<div style="text-align: center;">
  <img src="assets/env.png"/>
</div>

### 2. Use Chat Completion APIs to add the chat feature
**What I did:** Implemented the core chat engine using OpenAI's `gpt-4o` and `gpt-4o-mini` models, alongside Google's and Groq's APIs.  
**How I did it:** Created a dedicated `chatController.js` and modular services (`openaiService.js`, `geminiService.js`, `groqService.js`) on the backend. When a user sends a message, the backend formats the conversation history and sends a REST POST request to the respective provider's completion endpoint.

<div style="text-align: center;">
  <img src="assets/dropdownBox.png"/>
</div>

### 3. Handle full chat including replies and display full history
**What I did:** Ensured the AI remembers the context of the conversation, allowing for multi-turn chats.  
**How I did it:** Maintained a `messages` array for each conversation in the MongoDB database. Every time a new message is sent, the entire message history array is retrieved from the DB and sent as the payload to the API, ensuring the model understands the full context.

<div style="text-align: center;">
  <img src="assets/chat.png"/>
</div>

### 5. Save the chat history in a database
**What I did:** Used MongoDB to persistently save all user conversations.  
**How I did it:** Created Mongoose schemas (`Conversation` and `Message`). Every user prompt and assistant response is appended to the `messages` array of a specific `Conversation` document.

<div style="text-align: center;">
  <img src="assets/mongoDB.png"/>
</div>

### 6. Display old history, so users can select a history item and view it
**What I did:** Built a collapsible sidebar to display past chats, grouped by date.  
**How I did it:** The frontend makes a GET request to `/api/history` on load. The sidebar maps through the conversations. Clicking on an item updates the `activeId` state, which fetches the full message array for that specific conversation and renders it in the main chat window.

<div style="text-align: center;">
  <img src="assets/History.png"/>
</div>

---

## 🌟 Bonus Tasks (Completed)

### 1a. Add streaming for the model responses
**What I did:** Implemented real-time typewriter-style text generation.  
**How I did it:** Used Server-Sent Events (SSE). The backend services call the APIs with `stream: true` and pipe the response chunks to the client using `res.write()`. The frontend uses the native Fetch API to read the stream chunks dynamically and updates the state to render text letter-by-letter.

### 1b. Add other features in the chat:
#### i. Re-generate
**What I did:** Allowed users to get a new response for their last prompt.  
**How I did it:** Added a `Regenerate` button. Clicking it calls a specific backend endpoint that pops the last assistant message from the DB array and re-sends the remaining history to the AI model.
#### ii. User can edit his last prompt
**What I did:** Allowed users to fix typos or change their minds.  
**How I did it:** Clicking `Edit` replaces the user's text bubble with an input field. Submitting calls an endpoint that deletes both the old user prompt and the assistant's reply, replacing it with the new prompt and triggering a fresh API call.

<div style="text-align: center;">
  <img src="assets/edit.png"/>
</div>

#### iii. User can delete his last prompt
**What I did:** Allowed users to remove the last message pair.  
**How I did it:** A `Delete` button hits an endpoint that simply uses `.pop()` twice on the conversation array in the database to remove the last user/assistant interaction.

<div style="text-align: center;">
  <img src="assets/delete.png"/>
</div>

### 2. Use Ollama to install a small open-source model and test it
**What I did:** Integrated offline, privacy-first local models.  
**How I did it:** Installed Ollama locally and downloaded the `llama3` model. Added an `ollamaService.js` file in the backend that makes HTTP requests directly to the local Ollama instance on `http://127.0.0.1:11434`.

<div style="text-align: center;">
  <img src="assets/Ollama.png"/>
</div>

---

## 🌟🌟 Advanced Bonus Tasks (Completed)

### 1. Add Drop-down for the user to select the model
**What I did:** Created a robust model selector allowing users to switch models mid-conversation.  
**How I did it:** Built a custom React dropdown component. The selected model's ID is passed in the body of the chat request. The backend uses a factory pattern to route the request to the correct API provider (OpenAI, Gemini, Groq, or Ollama) based on the model prefix.

<div style="text-align: center;">
  <img src="assets/dropdownBox.png"/>
</div>

### 2a. Vision (Can attach images)
**What I did:** Enabled users to ask questions about images.  
**How I did it:** The frontend converts attached images to Base64 strings. If a vision-compatible model is selected (like GPT-4o), the backend formats the request array to include the image URL data structure required by the provider.


<div style="text-align: center;">
  <img src="assets/Attachimage.png"/>
</div>

### 2b. File input (Attaching files)
**What I did:** Allowed users to upload text-based files (like `.txt`, `.py`, `.js`).  
**How I did it:** The frontend reads the file content using the browser's `FileReader` API and automatically wraps the extracted text in markdown code blocks, appending it to the user's prompt before sending it to the backend.

<div style="text-align: center;">
  <img src="assets/attachfile.png"/>
</div>

### 2c. Generating images
**What I did:** Added a dedicated mode to create AI images.  
**How I did it:** Built an "Image Gen" tab. Users can generate images using OpenAI's DALL-E 3 (paid) or Pollinations.ai (free). The backend acts as a proxy to fetch the images and bypass CORS limitations, returning the image binary to the frontend.

<div style="text-align: center;">
  <img src="assets/imageGeneration.png"/>
</div>

### 2d. TTS and STT models
**What I did:** Added voice chat capabilities.  
**How I did it:** 
- **STT (Speech-to-Text):** The frontend records user audio using the `MediaRecorder` API, creates a Blob, and sends it to the backend. The backend forwards this to OpenAI's Whisper API for transcription.
- **TTS (Text-to-Speech):** When the user clicks "Listen", the backend sends the AI's text to OpenAI's `tts-1` API (`nova` voice), returning an audio buffer. The frontend plays it using an HTML5 `<audio>` element.

**Text to speech:**

<div style="text-align: center;">
  <img src="assets/TTSAndSTT.png"/>
</div>

**Speech to text:**

<div style="text-align: center;">
  <img src="assets/recording.png"/>
</div>

---
