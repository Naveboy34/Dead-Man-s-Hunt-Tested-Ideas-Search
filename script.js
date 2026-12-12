(function (document) {
    const $ = id => document.getElementById(id)
    const messageContainer = $('messageContainer');
    let totalResults = 0;

    /*function importJSON(file) {
        let saferFile = []; // Converts the big file into just the message content for now

        const reader = new FileReader();
        reader.onload = () => {
            try {
                let channelImport = JSON.parse(reader.result);

                channelImport.forEach(message => {
                    const newMessage = document.createElement('p');
                    rawText = message.content;

                    // Message replacements
                    rawText = rawText.replaceAll("**", "").replaceAll("__", "");

                    while (rawText.indexOf("<@") != -1) {
                        start = rawText.indexOf("<@");
                        end = rawText.indexOf(">", start)
                        rawText = rawText.substr(0, start) + "@User" + rawText.substr(end + 1);
                    }

                    while (rawText.indexOf("<#") != -1) {
                        start = rawText.indexOf("<#");
                        end = rawText.indexOf(">", start)
                        rawText = rawText.substr(0, start) + "#Channel" + rawText.substr(end + 1);
                    }

                    // Very light formatting
                    newMessage.textContent = rawText;
                    newMessage.style.color = "white"
                    messageContainer.appendChild(newMessage);
                    messageContainer.appendChild(document.createElement('hr'));
                    saferFile.push({ 'content': rawText });
                    totalResults += 1;
                });

                if (JSON.stringify(saferFile) != JSON.stringify(channelImport)) {
                    // Export Protocol
                    const json = JSON.stringify(saferFile), bytes = new Blob([json]).size;
                    const blob = new Blob([json], { type: 'application/json' }), url = URL.createObjectURL(blob)
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'Channel Export.json';
                    document.body.append(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 3000);
                }

                $('resultCount').textContent = "Result Count: " + totalResults;
            }
            catch (err) {
                alert('Improperly formatted file: ' + err.message);
            }
        };

        reader.onerror = () => alert('Unable to read this file');
        reader.readAsText(file);
    }*/


    async function readJSON() {
        const response = await fetch('Channel Export.json');
        const text = await response.json();

        // Reads the JSON file on GitHub. Expects the file to already be formatted
        text.forEach(message => {
            const newMessage = document.createElement('p');
            newMessage.textContent = message.content;
            newMessage.style.color = "white"
            messageContainer.appendChild(newMessage);
            messageContainer.appendChild(document.createElement('hr'))
            totalResults += 1;
        });

        $('resultCount').textContent = "Result Count: " + totalResults;
    }

    readJSON();


    function refreshMessageBody() {
        if (messageContainer.childElementCount == 0)
            return

        let resultCount = messageContainer.childElementCount;
        let terms = $('messageSearch').value.split(" ").map(e => e.toLowerCase());

        for (let i = 0; i < terms.length; i++) { // Allows searching of multi-word phrases
            terms[i] = terms[i].replaceAll("_", " ");
        }

        let messages = messageContainer.children;
        if (terms == false) { // Turns everything on if there's nothing in the search box
            for (let i = 0; i < messageContainer.childElementCount; i++)
                messages[i].style.display = "block";
            $('resultCount').textContent = "Result Count: " + totalResults;
        }

        else {
            for (let i = 0; i < messageContainer.childElementCount; i++) {
                messages[i].style.display = "block";
                if (messages[i].nodeName != "P") { // Ignore the horizontal lines
                    resultCount -= 1;
                    continue;
                }
                terms.forEach(term => {
                    if (!term)
                        return;
                    if (!messages[i].textContent.toLowerCase().includes(term)) { // Disable a message if there's any term searched that's not in it
                        resultCount -= 1;
                        messages[i].style.display = "none";
                        if (i > 0)
                            messages[i - 1].style.display = "none"; // Also removes the horizontal line
                        return;
                    }
                });
            }
            $('resultCount').textContent = "Result Count: " + resultCount;
        }
    }

    //$('importFile').onchange = e => { importJSON(e.target.files[0]); };
    $('messageSearch').oninput = refreshMessageBody;

})(document);