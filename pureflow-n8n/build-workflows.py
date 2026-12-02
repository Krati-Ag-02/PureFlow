import json, uuid
code = lambda f: open(f'code/{f}').read()
X = lambda n: '={{ $("Config").first().json.' + n + ' }}'
FS = 'https://firestore.googleapis.com/v1/projects/' + '{{ $("Config").first().json.projectId }}' + '/databases/(default)/documents'
AUTH = {"authentication": "predefinedCredentialType", "nodeCredentialType": "googleApi"}

nodes, conns = [], {}
def node(name, type_, ver, params, pos, **extra):
    n = {"parameters": params, "id": str(uuid.uuid4()), "name": name, "type": type_, "typeVersion": ver, "position": pos}
    n.update(extra); nodes.append(n); return name
def link(a, b, out=0):
    conns.setdefault(a, {"main": []})
    while len(conns[a]["main"]) <= out: conns[a]["main"].append([])
    conns[a]["main"][out].append({"node": b, "type": "main", "index": 0})
def cond(left, op_type, op, single=True):
    return {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict", "version": 2},
            "conditions": [{"id": str(uuid.uuid4()), "leftValue": left, "rightValue": "", "operator": {"type": op_type, "operation": op, "singleValue": single}}], "combinator": "and"}, "options": {}}
def codeNode(name, f, pos): return node(name, "n8n-nodes-base.code", 2, {"jsCode": code(f)}, pos)

cfgvals = [("projectId", "YOUR_FIREBASE_PROJECT_ID"), ("siteUrl", "https://YOUR-ADMIN-SITE.vercel.app"), ("geminiKey", "YOUR_GEMINI_API_KEY"),
           ("geminiModel", "gemini-2.0-flash"), ("cloudName", "YOUR_CLOUDINARY_CLOUD_NAME"), ("uploadPreset", "YOUR_UNSIGNED_UPLOAD_PRESET"),
           ("igUserId", ""), ("igToken", "")]

node("Every day at 10:00", "n8n-nodes-base.scheduleTrigger", 1.2, {"rule": {"interval": [{"field": "days", "daysInterval": 1, "triggerAtHour": 10}]}}, [0, 300])
node("Config", "n8n-nodes-base.set", 3.4, {"assignments": {"assignments": [{"id": str(uuid.uuid4()), "name": k, "value": v, "type": "string"} for k, v in cfgvals]}, "options": {}}, [220, 300],
     notes="Fill these values in the n8n editor. Leave igUserId and igToken EMPTY until the Instagram account is ready: the workflow then logs 'skipped_not_configured' instead of posting.", notesInFlow=True)
node("Get products", "n8n-nodes-base.httpRequest", 4.2, {"method": "GET", "url": "=" + FS + "/products?pageSize=300", **AUTH, "options": {}}, [440, 300], retryOnFail=True, maxTries=2)
codeNode("Flatten products", "flatten-products.js", [660, 300])
codeNode("Pick product", "pick-product.js", [880, 300]).__class__
# Pick product must run once for all items
nodes[-1]["parameters"]["mode"] = "runOnceForAllItems"
nodes[3]["parameters"]["mode"] = "runOnceForAllItems"
gem_prompt = ('="You write Instagram posts for PureFlow, an Indian water purifier brand. Product: " + $json.productName + " (" + $json.category + ", " + $json.capacity + ", " + $json.tech + "). Price: Rs " + $json.price + ". '
              'Write a warm, engaging caption under 450 characters with one or two emojis and a call to action to shop in the PureFlow app. Do NOT invent discounts, certifications, awards or health claims. '
              'Return ONLY JSON: {\\"caption\\": string, \\"hashtags\\": string[] with 10 to 12 relevant hashtags without the # symbol}."')
node("Write caption (Gemini)", "n8n-nodes-base.httpRequest", 4.2, {"method": "POST",
     "url": '={{ "https://generativelanguage.googleapis.com/v1beta/models/" + ($("Config").first().json.geminiModel || "gemini-2.0-flash") + ":generateContent" }}',
     "sendHeaders": True, "headerParameters": {"parameters": [{"name": "x-goog-api-key", "value": X("geminiKey")}]},
     "sendBody": True, "specifyBody": "json",
     "jsonBody": "={{ JSON.stringify({ contents: [{ parts: [{ text: " + gem_prompt[1:] + " }] }], generationConfig: { responseMimeType: 'application/json' } }) }}", "options": {}},
     [1100, 300], retryOnFail=True, maxTries=2)
codeNode("Build caption", "build-caption.js", [1320, 300])
node("Generate image (AI)", "n8n-nodes-base.httpRequest", 4.2, {"method": "GET",
     "url": '={{ "https://image.pollinations.ai/prompt/" + encodeURIComponent($json.imagePrompt) + "?width=1080&height=1080&nologo=true" }}',
     "options": {"timeout": 120000, "response": {"response": {"responseFormat": "file", "outputPropertyName": "data"}}}}, [1540, 300], onError="continueRegularOutput")
node("Image generated?", "n8n-nodes-base.if", 2.2, cond("={{ !!($binary && $binary.data) }}", "boolean", "true"), [1760, 300])
cl = '={{ "https://api.cloudinary.com/v1_1/" + $("Config").first().json.cloudName + "/image/upload" }}'
node("Upload AI image", "n8n-nodes-base.httpRequest", 4.2, {"method": "POST", "url": cl, "sendBody": True, "contentType": "multipart-form-data",
     "bodyParameters": {"parameters": [{"parameterType": "formBinaryData", "name": "file", "inputDataFieldName": "data"}, {"name": "upload_preset", "value": X("uploadPreset")}]}, "options": {}}, [1980, 220], retryOnFail=True, maxTries=2)
node("Upload stored illustration", "n8n-nodes-base.httpRequest", 4.2, {"method": "POST", "url": cl, "sendBody": True, "contentType": "multipart-form-data",
     "bodyParameters": {"parameters": [{"name": "file", "value": '={{ $("Build caption").first().json.fallbackImageUrl }}'}, {"name": "upload_preset", "value": X("uploadPreset")}]}, "options": {}}, [1980, 400], retryOnFail=True, maxTries=2)
codeNode("Build image URL", "build-image-url.js", [2200, 300])
node("Instagram connected?", "n8n-nodes-base.if", 2.2, {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict", "version": 2}, "conditions": [
     {"id": str(uuid.uuid4()), "leftValue": X("igUserId"), "rightValue": "", "operator": {"type": "string", "operation": "notEmpty", "singleValue": True}},
     {"id": str(uuid.uuid4()), "leftValue": X("igToken"), "rightValue": "", "operator": {"type": "string", "operation": "notEmpty", "singleValue": True}}], "combinator": "and"}, "options": {}}, [2420, 300])
G = "https://graph.facebook.com/v21.0/"
node("Create Instagram container", "n8n-nodes-base.httpRequest", 4.2, {"method": "POST", "url": '={{ "' + G + '" + $("Config").first().json.igUserId + "/media" }}', "sendBody": True, "contentType": "form-urlencoded",
     "bodyParameters": {"parameters": [{"name": "image_url", "value": "={{ $json.imageUrl }}"}, {"name": "caption", "value": "={{ $json.caption }}"}, {"name": "access_token", "value": X("igToken")}]}, "options": {}}, [2640, 200], retryOnFail=True, maxTries=2)
node("Wait 20 seconds", "n8n-nodes-base.wait", 1.1, {"amount": 20, "unit": "seconds"}, [2860, 200])
node("Publish to Instagram", "n8n-nodes-base.httpRequest", 4.2, {"method": "POST", "url": '={{ "' + G + '" + $("Config").first().json.igUserId + "/media_publish" }}', "sendBody": True, "contentType": "form-urlencoded",
     "bodyParameters": {"parameters": [{"name": "creation_id", "value": '={{ $("Create Instagram container").first().json.id }}'}, {"name": "access_token", "value": X("igToken")}]}, "options": {}}, [3080, 200])
node("Mark published", "n8n-nodes-base.code", 2, {"jsCode": "const base = $('Build image URL').first().json;\nreturn [{ json: { ...base, instagramPostId: $input.first().json.id, __status: 'published' } }];"}, [3300, 200])
node("Save post time", "n8n-nodes-base.httpRequest", 4.2, {"method": "PATCH", "url": "=" + FS + "/products/{{ $json.productId }}?updateMask.fieldPaths=instagramPostedAt", **AUTH, "sendBody": True, "specifyBody": "json",
     "jsonBody": '={{ JSON.stringify({ fields: { instagramPostedAt: { timestampValue: new Date().toISOString() } } }) }}', "options": {}}, [3520, 120])
node("Mark skipped", "n8n-nodes-base.code", 2, {"jsCode": "const base = $input.first().json;\nreturn [{ json: { ...base, __status: 'skipped_not_configured' } }];"}, [2640, 420])
codeNode("Prepare log", "prepare-log.js", [3520, 300])
nodes[-1]["parameters"]["mode"] = "runOnceForAllItems"
node("Write log", "n8n-nodes-base.httpRequest", 4.2, {"method": "POST", "url": "=" + FS + "/instagramLogs", **AUTH, "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json.body) }}", "options": {}}, [3740, 300])

for a, b in [("Every day at 10:00", "Config"), ("Config", "Get products"), ("Get products", "Flatten products"), ("Flatten products", "Pick product"), ("Pick product", "Write caption (Gemini)"),
             ("Write caption (Gemini)", "Build caption"), ("Build caption", "Generate image (AI)"), ("Generate image (AI)", "Image generated?"),
             ("Upload AI image", "Build image URL"), ("Upload stored illustration", "Build image URL"), ("Build image URL", "Instagram connected?"),
             ("Create Instagram container", "Wait 20 seconds"), ("Wait 20 seconds", "Publish to Instagram"), ("Publish to Instagram", "Mark published"),
             ("Mark published", "Save post time"), ("Mark published", "Prepare log"), ("Mark skipped", "Prepare log"), ("Prepare log", "Write log")]: link(a, b)
link("Image generated?", "Upload AI image", 0); link("Image generated?", "Upload stored illustration", 1)
link("Instagram connected?", "Create Instagram container", 0); link("Instagram connected?", "Mark skipped", 1)

wf = {"name": "PureFlow - Daily Instagram post", "nodes": nodes, "connections": conns, "settings": {"executionOrder": "v1"}, "active": False}
json.dump(wf, open('pureflow-instagram-daily.json', 'w'), indent=2)

# ---- error workflow ----
nodes, conns = [], {}
node("Error Trigger", "n8n-nodes-base.errorTrigger", 1, {}, [0, 0])
node("Config", "n8n-nodes-base.set", 3.4, {"assignments": {"assignments": [{"id": str(uuid.uuid4()), "name": "projectId", "value": "YOUR_FIREBASE_PROJECT_ID", "type": "string"}]}, "options": {}}, [220, 0])
codeNode("Prepare error log", "error-log.js", [440, 0])
node("Write error log", "n8n-nodes-base.httpRequest", 4.2, {"method": "POST", "url": "=" + FS + "/instagramLogs", **AUTH, "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json.body) }}", "options": {}}, [660, 0])
link("Error Trigger", "Config"); link("Config", "Prepare error log"); link("Prepare error log", "Write error log")
json.dump({"name": "PureFlow - Instagram error logger", "nodes": nodes, "connections": conns, "settings": {"executionOrder": "v1"}, "active": False}, open('pureflow-error-logger.json', 'w'), indent=2)
print('written')
