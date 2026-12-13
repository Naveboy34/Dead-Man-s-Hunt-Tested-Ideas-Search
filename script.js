(function (document) {
    const $ = id => document.getElementById(id)
    const messageContainer = $('messageContainer');
    let totalResults = 0;
    let terms = [];
    let highlight = new Highlight();
    let highlightedMessages = new Set();

    function importJSON(file) {
        totalResults = 0;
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
                        rawText = rawText.substr(0, start) + "@user" + rawText.substr(end + 1);
                    }

                    while (rawText.indexOf("<#") != -1) {
                        start = rawText.indexOf("<#");
                        end = rawText.indexOf(">", start)
                        rawText = rawText.substr(0, start) + "#channel" + rawText.substr(end + 1);
                    }

                    // Very light formatting
                    newMessage.textContent = rawText;
                    newMessage.style.color = "white";
                    messageContainer.appendChild(newMessage);
                    messageContainer.appendChild(document.createElement('hr'));
                    observer.observe(newMessage);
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

                const params = new URLSearchParams(window.location.search)
                if (params != false) {
                    if (params.get("terms")) {
                        searchedTerms = params.get("terms").split(" ");
                        $('messageSearch').value = params.get("terms");
                    }
                    $('showHighlight').checked = params.get("highlight");
                    $('searchFullWords').checked = params.get("fullwords");
                }
                refreshMessageBody();
            }
            catch (err) {
                alert('Improperly formatted file: ' + err.message);
            }
        };

        reader.onerror = () => alert('Unable to read this file');
        reader.readAsText(file);
    }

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
            observer.observe(newMessage);
            totalResults += 1;
        });

        $('resultCount').textContent = "Result Count: " + totalResults;

        const params = new URLSearchParams(window.location.search)
        if (params != false) {
            if (params.get("terms")) {
                searchedTerms = params.get("terms").split(" ");
                $('messageSearch').value = params.get("terms");
            }
            $('showHighlight').checked = params.get("highlight");
            $('searchFullWords').checked = params.get("fullwords");
        }
        refreshMessageBody();
    }

    readJSON();

    function refreshMessageBody() {
        if (messageContainer.childElementCount == 0)
            return

        let resultCount = totalResults;
        terms = $('messageSearch').value.split(" ").map(e => e.toLowerCase());

        const url = new URL(window.location.href);
        url.searchParams.delete("terms");
        url.searchParams.delete("highlight");
        url.searchParams.delete("fullwords");
        let unfilteredTermList = [];

        for (let i = 0; i < terms.length; i++) { // Allows searching of multi-word phrases and gets rid of bad terms
            if (terms[i].replaceAll("_", " ") == false) {
                terms.splice(i, 1);
                i--;
                continue;
            }
            unfilteredTermList.push(terms[i]);
            terms[i] = terms[i].replaceAll("_", " ");
        }

        if (terms != false)
            url.searchParams.append("terms", unfilteredTermList.join(" "));
        if ($('showHighlight').checked) // Only appends the checkboxes if they're checked
            url.searchParams.append("highlight", true);
        if ($('searchFullWords').checked)
            url.searchParams.append("fullwords", true);

        window.history.pushState({}, '', url);

        let messages = messageContainer.children;
        highlight.clear();
        highlightedMessages.clear();
        CSS.highlights.delete("term-highlight");

        if (terms == false) { // Turns everything on if there's nothing in the search box
            for (let i = 0; i < messageContainer.childElementCount; i++)
                messages[i].style.display = "block"
            $('resultCount').textContent = "Result Count: " + resultCount;
        }

        else {
            for (let i = 0; i < messageContainer.childElementCount; i++) {
                let message = messages[i];
                message.style.display = "block";

                if (message.nodeName != "P") // Ignore the horizontal lines
                    continue;

                let messageText = message.textContent.toLowerCase();
                if ($("searchFullWords").checked) {
                    messageText = messageText.split(/[,;:.()*\[\]\-\s]+/)
                }

                for (let j = 0; j < terms.length; j++) {
                    let term = terms[j];

                    if (term.replace(/\s/g, "") == '') // Filter pure spaces out
                        continue;

                    if (!messageText.includes(term)) { // Disable a message if there's any term searched that's not in it
                        resultCount -= 1;
                        message.style.display = "none";
                        if (i > 0)
                            messages[i - 1].style.display = "none"; // Also removes the horizontal line
                        break;
                    }
                }
            }

            $('resultCount').textContent = "Result Count: " + resultCount;
        }

        for (const message of messages) {
            if (message.nodeName == "P") {
                const rect = message.getBoundingClientRect();
                if (rect.bottom > 0 && rect.top < window.innerHeight && $('showHighlight').checked && !highlightedMessages.has(message)) {
                    highlightTerms(message);
                }
            }
        }
    }

    function highlightTerms(message) {
        // Highlight all instances of the term in the message
        let textNode = message.firstChild;
        let messageText = message.textContent.toLowerCase();
        let filteredMessageText = messageText.replace(/[,;:.()*\[\]\-\s]+/g, " ");

        for (let i = 0; i < terms.length; i++) {
            let searchIndex = 0;
            let term = terms[i];
            let messageFilterDisp = 0; // Tracks the character difference between the raw message text and the filtered one
            while (true) {
                let filteredTermIndex = filteredMessageText.indexOf(term, searchIndex);
                let messageTermIndex = messageText.indexOf(term, searchIndex + messageFilterDisp);
                messageFilterDisp = messageTermIndex - filteredTermIndex;

                if (filteredTermIndex == -1)
                    break;

                if ($("searchFullWords").checked) {
                    if ((filteredTermIndex != 0 && filteredMessageText.charAt(filteredTermIndex - 1) != " ") || (filteredTermIndex != filteredMessageText.length - term.length && filteredMessageText.charAt(filteredTermIndex + term.length) != " ")) {
                        searchIndex = filteredTermIndex + term.length;
                        continue;
                    }
                }

                let range = document.createRange();
                range.setStart(textNode, messageTermIndex);
                range.setEnd(textNode, messageTermIndex + term.length);
                highlight.add(range);

                searchIndex = filteredTermIndex + term.length;
            }
        }
        highlightedMessages.add(message);
        CSS.highlights.set("term-highlight", highlight);
    }

    $('importFile').onchange = e => { importJSON(e.target.files[0]); };
    $('messageSearch').oninput = refreshMessageBody;
    $('showHighlight').onchange = refreshMessageBody;
    $('searchFullWords').onchange = refreshMessageBody;

    let observer = new IntersectionObserver((entries) => { // Only highlight on-screen messages for performance
        entries.forEach(entry => {
            if (entry.isIntersecting && terms != false && !highlightedMessages.has(entry) && $('showHighlight').checked) {
                highlightTerms(entry.target);
            }
        });
    });

})(document);