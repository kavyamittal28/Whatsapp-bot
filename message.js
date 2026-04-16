const messageService = {
    async sendMessage(to, text) {
        const url = `https://graph.facebook.com/${process.env.API_VERSION}/${process.env.PHONE_NUMBER_ID}/messages`;

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    messaging_product: "whatsapp",
                    to,
                    text: { body: text }
                })
            });

            const data = await response.text();
            console.log("WhatsApp response:", data);

            return { success: true };
        } catch (err) {
            console.error("sendMessage error:", err);
            return { success: false, error: err.message };
        }
    }
};

export default messageService;
