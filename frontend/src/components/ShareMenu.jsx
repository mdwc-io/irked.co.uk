


/**
 * Share button with dropdown menu for various platforms
 */
const ShareMenu = ({ 
  post, 
  onShareTwitter, 
  onShareLinkedIn, 
  onCopyLink, 
  linkCopied 
}) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="font-sans text-gray-600">
          <Share2 className="w-4 h-4 mr-1" />
          Share
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem 
          onClick={() => onShareTwitter(post)}
          className="cursor-pointer"
          data-testid="share-twitter"
        >
          <Twitter className="w-4 h-4 mr-2" />
          Share on Twitter
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => onShareLinkedIn(post)}
          className="cursor-pointer"
          data-testid="share-linkedin"
        >
          <Linkedin className="w-4 h-4 mr-2" />
          Share on LinkedIn
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={onCopyLink}
          className="cursor-pointer"
          data-testid="share-copy-link"
        >
          {linkCopied ? (
            <>
              <Check className="w-4 h-4 mr-2 text-green-500" />
              Link copied!
            </>
          ) : (
            <>
              <Link2 className="w-4 h-4 mr-2" />
              Copy link
            </>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ShareMenu;
