<?php
declare(strict_types=1);

namespace App\Service;

use App\Exception\TokenInvalid;
use App\Model\Entity\User;
use App\Service\Authentication\EmailVerificationTokenEncoder;
use App\Service\UrlGenerator\VerificationUrlGenerator;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Email;

readonly class EmailVerifier {
	function __construct(
		private MailerInterface $mailer,
		private string $fromEmail,
		private EmailVerificationTokenEncoder $tokenEncoder,
		private VerificationUrlGenerator $verificationUrlGenerator,
	)
	{

	}

	public function sendEmail(User $user): void {
        //TODO fix email message
        $token = $this->tokenEncoder->create($user);
		$url = $this->verificationUrlGenerator->generate()->expand(['userId' => $user->getId(), 'token' => $token]);
		// Escape user-controlled values before they go into the HTML body.
		$name = htmlspecialchars($user->getFirstName(), ENT_QUOTES | ENT_HTML5, 'UTF-8');
		$href = htmlspecialchars((string) $url, ENT_QUOTES | ENT_HTML5, 'UTF-8');
		$email = (new Email())
			->from($this->fromEmail)
			->to($user->getEmail())
			->subject('Confirm Your Email')
            ->html("
<html>
    <body style='font-family: Arial, sans-serif'>
        <h1><b>Please confirm your email address</b></h1>
        <p>{$name}, please take a moment to confirm your email for your account.
			To proceed with email confirmation, please use the following link within the next 10 minutes.</p>
        <p><a href='{$href}' target='_blank' rel='noopener'>Click here to confirm your email</a></p>
    </body>
</html>");
		$this->mailer->send($email);
	}

	public function verify(User $user, string $token): void {
		$tokenUser = $this->tokenEncoder->verify($token);

        if ($tokenUser->getId() !== $user->getId())
            throw new TokenInvalid();

        $tokenUser->setEmailVerified(true);
	}
}
