(function (document) {
    const $ = id => document.getElementById(id)
    const messageContainer = $('messageContainer');

    /*function importJSON(file) {
        let saferFile = []; // Converts the big file into just the message content for now
        const reader = new FileReader();
        reader.onload = () => {
            try {
                let importState = JSON.parse(reader.result);

                importState.forEach(message => {
                    const newMessage = document.createElement('p');
                    rawText = message.content;
                    rawText = rawText.replaceAll("**", "").replaceAll("__", "");
                    newMessage.textContent = rawText;
                    newMessage.style.color = "white"
                    messageContainer.appendChild(newMessage);
                    messageContainer.appendChild(document.createElement('hr'))
                    if (message.author) {
                        delete message.author
                        saferFile.push({ 'content': message.content })
                    }
                });

                if (saferFile) {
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

        text.forEach(message => {
            const newMessage = document.createElement('p');
            rawText = message.content;
            rawText = rawText.replaceAll("**", "").replaceAll("__", "");
            newMessage.textContent = rawText;
            newMessage.style.color = "white"
            messageContainer.appendChild(newMessage);
            messageContainer.appendChild(document.createElement('hr'))
        });
    }

    readJSON();

    function refreshMessageBody() {
        if (messageContainer.childElementCount == 0)
            return

        let terms = $('messageSearch').value.split(" ").map(e => e.toLowerCase())


        for (let i = 0; i < terms.length; i++) {
            terms[i] = terms[i].replaceAll("_", " ");
        }

        let messages = messageContainer.children;
        if (terms == false) {
            for (let i = 0; i < messageContainer.childElementCount; i++)
                messages[i].style.display = "block";
        }

        else {
            for (let i = 0; i < messageContainer.childElementCount; i++) {
                messages[i].style.display = "block";
                if (messages[i].nodeName != "P")
                    continue;
                terms.forEach(term => {
                    if (!term)
                        return;
                    if (!messages[i].textContent.toLowerCase().includes(term)) {
                        messages[i].style.display = "none";
                        if (i > 0)
                            messages[i - 1].style.display = "none";
                        return;
                    }
                });
            }
        }
    }

    //$('importFile').onchange = e => { importJSON(e.target.files[0]); };

    $('messageSearch').oninput = refreshMessageBody;

})(document);