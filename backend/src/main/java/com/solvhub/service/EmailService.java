package com.solvhub.service;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class EmailService {

    @Value("${resend.api.key:}")
    private String resendApiKey;

    private static final String FRONTEND_URL = "https://www.solvhub.fr";
    private static final String RESEND_URL = "https://api.resend.com/emails";

    private final RestClient restClient;

    public EmailService() {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(10));

        this.restClient = RestClient.builder()
                .requestFactory(requestFactory)
                .build();
    }

    public void sendVerificationEmail(String to, String token) {
        String verificationUrl = FRONTEND_URL + "/verify?token=" + token;

        String htmlContent = "<div style=\"font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;\">"
                + "<h2 style=\"color: #4F46E5;\">SolvHub</h2>"
                + "<p>Bienvenue sur SolvHub !</p>"
                + "<p>Pour vérifier votre compte, veuillez cliquer sur le lien ci-dessous :</p>"
                + "<p style=\"margin: 30px 0;\">"
                + "<a href=\"" + verificationUrl
                + "\" target=\"_blank\" style=\"color: #4F46E5; font-size: 16px; font-weight: bold; text-decoration: underline;\">Cliquer ici pour vérifier mon compte</a>"
                + "</p>"
                + "<p style=\"font-size: 0.9em; color: #555;\">Si le lien ne fonctionne pas, copiez-collez cette URL dans votre navigateur :<br>"
                + "<a href=\"" + verificationUrl + "\" style=\"color: #6b7280; word-break: break-all;\">"
                + verificationUrl + "</a></p>"
                + "<p style=\"color: #6b7280; font-size: 0.9em;\">Ce lien expire dans 24 heures.</p>"
                + "<p style=\"color: #6b7280; font-size: 0.9em;\">À bientôt sur SolvHub !</p>"
                + "</div>";

        sendEmailViaApi(to, "Vérifiez votre compte SolvHub", htmlContent, true);
    }

    public void sendNewSolutionNotification(String toEmail, String username, String problemTitle, Integer problemId) {
        String problemUrl = FRONTEND_URL + "/problem/" + problemId;
        String subject = "Nouvelle solution pour votre problème : " + problemTitle;

        String htmlContent = "<div style=\"font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;\">"
                + "<h2 style=\"color: #4F46E5;\">SolvHub</h2>"
                + "<p>Bonjour <strong>" + username + "</strong>,</p>"
                + "<p>Une nouvelle solution vient d'être postée pour votre problème : <em>" + problemTitle + "</em></p>"
                + "<div style=\"text-align: center; margin: 30px 0;\">"
                + "<a href=\"" + problemUrl
                + "\" style=\"background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;\">Voir la solution</a>"
                + "</div>"
                + "<p style=\"color: #6b7280; font-size: 0.9em;\">À bientôt sur SolvHub !</p>"
                + "</div>";

        sendEmailViaApi(toEmail, subject, htmlContent, true);
    }

    private void sendEmailViaApi(String to, String subject, String content, boolean isHtml) {
        try {
            Map<String, Object> body = new HashMap<>();
            body.put("from", "contact@solvhub.fr");
            body.put("to", new String[] { to });
            body.put("subject", subject);

            if (isHtml) {
                body.put("html", content);
            } else {
                body.put("text", content);
            }

            restClient.post()
                    .uri(RESEND_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .headers(headers -> headers.setBearerAuth(resendApiKey))
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            System.err.println("Erreur envoi email Resend API : " + e.getMessage());
        }
    }

    public void sendContactEmail(String fromEmail, String senderName, String message) {
        String subject = "[SolvHub Contact] Message de " + senderName;

        String htmlContent = "<div style=\"font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;\">"
                + "<h2 style=\"color: #4F46E5;\">Nouveau message de contact</h2>"
                + "<p><b>Nom :</b> " + senderName + "</p>"
                + "<p><b>Email de l'expéditeur :</b> " + fromEmail + "</p>"
                + "<p><b>Message :</b></p>"
                + "<p style=\"background: #f1f5f9; padding: 15px; border-radius: 6px; white-space: pre-wrap;\">" + message + "</p>"
                + "<p style=\"color: #6b7280; font-size: 0.9em; margin-top: 20px;\">Envoyé depuis le formulaire de contact de SolvHub.</p>"
                + "</div>";

        sendEmailViaApi("alexandre.cubizolle@gmail.com", subject, htmlContent, true);
    }
}